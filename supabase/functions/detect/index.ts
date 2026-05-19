/**
 * AI Detection Edge Function — Entry Point
 *
 * Routes to the correct detector based on user tier.
 * Strategy pattern allows adding new providers without refactoring.
 *
 * POST /functions/v1/detect
 * Body: { text: string, provider?: "internal" | "originality" | "zerogpt" }
 */

import { serve } from "https://deno.land/std@0.208.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { InternalDetector } from "./internal.ts";
import { OriginalityDetector } from "./originality.ts";
import { ZeroGPTDetector } from "./zerogpt.ts";
import type { Detector, DetectionResult, DetectorProvider } from "./types.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

/**
 * Get the appropriate detector for the user's plan tier.
 */
function getDetector(provider: DetectorProvider): Detector {
  switch (provider) {
    case "internal":
      return new InternalDetector();
    case "originality":
      return new OriginalityDetector(Deno.env.get("ORIGINALITY_API_KEY"));
    case "zerogpt":
      return new ZeroGPTDetector(Deno.env.get("ZEROGPT_API_KEY"));
    default:
      return new InternalDetector();
  }
}

/**
 * Select default provider based on user plan tier.
 */
function getDefaultProvider(planTier: string): DetectorProvider {
  switch (planTier) {
    case "premium":
      // Premium gets Originality.ai when available, fallback to internal
      return Deno.env.get("ORIGINALITY_API_KEY") ? "originality" : "internal";
    case "pro":
      // Pro gets ZeroGPT when available, fallback to internal
      return Deno.env.get("ZEROGPT_API_KEY") ? "zerogpt" : "internal";
    default:
      return "internal";
  }
}

serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // Verify auth
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ success: false, error: { code: "AUTH_REQUIRED", message: "Authentication required" } }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return new Response(
        JSON.stringify({ success: false, error: { code: "AUTH_REQUIRED", message: "Invalid token" } }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Parse request
    const { text, provider: requestedProvider } = await req.json();

    if (!text || typeof text !== "string" || text.trim().length < 50) {
      return new Response(
        JSON.stringify({ success: false, error: { code: "VALIDATION_FAILED", message: "Text must be at least 50 characters" } }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get user plan
    const { data: userData } = await supabase
      .from("users")
      .select("plan_tier")
      .eq("id", user.id)
      .single();

    const planTier = userData?.plan_tier || "free";
    const provider = requestedProvider || getDefaultProvider(planTier);

    // Run detection
    const detector = getDetector(provider);
    const result: DetectionResult = await detector.detect(text.trim());

    return new Response(
      JSON.stringify({ success: true, data: result }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Detection error:", error);

    // Fallback to internal detector on any provider failure
    if (error.message?.includes("not yet implemented") || error.message?.includes("not configured")) {
      try {
        const { text } = await req.clone().json();
        const fallback = new InternalDetector();
        const result = await fallback.detect(text);
        return new Response(
          JSON.stringify({ success: true, data: { ...result, fallback: true } }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      } catch {
        // Fall through to generic error
      }
    }

    return new Response(
      JSON.stringify({ success: false, error: { code: "INTERNAL_ERROR", message: "Detection failed" } }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
