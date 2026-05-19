/**
 * Humanize Edge Function — Main entry point
 *
 * POST /functions/v1/humanize
 *
 * Accepts text + mode + intensity, runs the multi-pass humanization pipeline
 * with AI detection feedback loop, streams results via SSE.
 *
 * Auth: Supabase JWT required
 * Credits: Deducted atomically on success
 */

import { serve } from "https://deno.land/std@0.208.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { runPipeline, PipelineError } from "./pipeline.ts";
import { ValidationError } from "./text-processor.ts";
import { PLAN_CONFIGS } from "../_shared/constants.ts";
import type { WritingMode, Intensity, PlanTier, SSEEvent } from "./types.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Valid values for request validation
const VALID_MODES: WritingMode[] = ["standard", "academic", "creative", "casual", "formal", "marketing", "essay", "technical"];
const VALID_INTENSITIES: Intensity[] = ["light", "medium", "aggressive"];

serve(async (req: Request) => {
  // Handle CORS
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  // Only POST allowed
  if (req.method !== "POST") {
    return jsonError("Method not allowed", "VALIDATION_FAILED", 405);
  }

  try {
    // ==========================================
    // 1. AUTHENTICATE
    // ==========================================
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return jsonError("Authentication required", "AUTH_REQUIRED", 401);
    }

    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );

    const supabaseUser = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user }, error: authError } = await supabaseUser.auth.getUser();
    if (authError || !user) {
      return jsonError("Invalid or expired token", "AUTH_REQUIRED", 401);
    }

    // ==========================================
    // 2. PARSE & VALIDATE REQUEST
    // ==========================================
    const body = await req.json();
    const { text, mode = "standard", intensity = "medium" } = body;

    if (!text || typeof text !== "string") {
      return jsonError("Text is required", "VALIDATION_FAILED", 400);
    }

    if (!VALID_MODES.includes(mode)) {
      return jsonError(`Invalid mode: ${mode}`, "VALIDATION_FAILED", 400);
    }

    if (!VALID_INTENSITIES.includes(intensity)) {
      return jsonError(`Invalid intensity: ${intensity}`, "VALIDATION_FAILED", 400);
    }

    // ==========================================
    // 3. GET USER CONTEXT (plan + credits)
    // ==========================================
    const { data: userData, error: userError } = await supabaseAdmin
      .from("users")
      .select("plan_tier")
      .eq("id", user.id)
      .single();

    if (userError || !userData) {
      return jsonError("User not found", "INTERNAL_ERROR", 500);
    }

    const planTier = userData.plan_tier as PlanTier;

    // Check credits BEFORE processing
    const { data: credits, error: creditError } = await supabaseAdmin
      .from("credits")
      .select("words_used_this_month, words_limit, bonus_credits")
      .eq("user_id", user.id)
      .single();

    if (creditError || !credits) {
      return jsonError("Credit info not found", "INTERNAL_ERROR", 500);
    }

    const monthlyRemaining = credits.words_limit - credits.words_used_this_month;
    const totalAvailable = monthlyRemaining + credits.bonus_credits;
    const wordCount = text.trim().split(/\s+/).length;

    if (wordCount > totalAvailable) {
      return jsonError(
        `Insufficient credits. You have ${totalAvailable} words remaining. This text is ${wordCount} words.`,
        "CREDITS_EXCEEDED",
        402
      );
    }

    // ==========================================
    // 4. START SSE STREAM
    // ==========================================
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        const sendEvent = (event: SSEEvent) => {
          const data = `event: ${event.event}\ndata: ${JSON.stringify(event.data)}\n\n`;
          controller.enqueue(encoder.encode(data));
        };

        try {
          // ==========================================
          // 5. RUN PIPELINE
          // ==========================================
          const result = await runPipeline(
            { text, mode, intensity, userId: user.id, planTier },
            { onEvent: sendEvent }
          );

          // ==========================================
          // 6. DEDUCT CREDITS (atomic)
          // ==========================================
          const { data: deductResult, error: deductError } = await supabaseAdmin
            .rpc("deduct_credits", { p_user_id: user.id, p_words: result.credits_used });

          if (deductError || deductResult === false) {
            // Credits were consumed by someone else in the meantime
            sendEvent({
              event: "error",
              data: { code: "CREDITS_EXCEEDED", message: "Credits exhausted during processing" },
            });
            controller.close();
            return;
          }

          // Get updated balance
          const { data: updatedCredits } = await supabaseAdmin
            .from("credits")
            .select("words_used_this_month, words_limit, bonus_credits")
            .eq("user_id", user.id)
            .single();

          const remaining = updatedCredits
            ? (updatedCredits.words_limit - updatedCredits.words_used_this_month) + updatedCredits.bonus_credits
            : 0;

          result.credits_remaining = remaining;

          // ==========================================
          // 7. SAVE TO DATABASE
          // ==========================================
          await supabaseAdmin.from("humanizations").insert({
            id: result.id,
            user_id: user.id,
            original_text: text,
            humanized_text: result.humanized_text,
            mode: result.mode,
            intensity: result.intensity,
            passes_used: result.passes_used,
            ai_score_before: result.ai_score_before,
            ai_score_after: result.ai_score_after,
            word_count: result.original_word_count,
            model_used: result.model_used,
            processing_time_ms: result.processing_time_ms,
          });

          // Log usage
          await supabaseAdmin.from("usage_logs").insert({
            user_id: user.id,
            humanization_id: result.id,
            words_processed: result.original_word_count,
            tokens_used: 0, // TODO: track actual token usage
            model_used: result.model_used,
            cost_estimate: 0,
          });

          // ==========================================
          // 8. SEND FINAL RESULT
          // ==========================================
          sendEvent({ event: "done", data: result });
        } catch (error) {
          console.error("Pipeline error:", error);

          if (error instanceof ValidationError) {
            sendEvent({ event: "error", data: { code: "VALIDATION_FAILED", message: error.message } });
          } else if (error instanceof PipelineError) {
            sendEvent({ event: "error", data: { code: error.code, message: error.message } });
          } else {
            sendEvent({ event: "error", data: { code: "INTERNAL_ERROR", message: "An unexpected error occurred" } });
          }
        }

        controller.close();
      },
    });

    return new Response(stream, {
      headers: {
        ...corsHeaders,
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        "Connection": "keep-alive",
        "X-Accel-Buffering": "no",
      },
    });
  } catch (error) {
    console.error("Request error:", error);

    if (error instanceof SyntaxError) {
      return jsonError("Invalid JSON in request body", "VALIDATION_FAILED", 400);
    }

    return jsonError("Internal server error", "INTERNAL_ERROR", 500);
  }
});

/**
 * Helper to return a JSON error response (for non-streaming errors).
 */
function jsonError(message: string, code: string, status: number): Response {
  return new Response(
    JSON.stringify({ success: false, error: { code, message } }),
    {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    }
  );
}
