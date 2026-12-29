import { createReplyStream } from "./reply-stream.js";
import { customerTurn, completeSuggestions, turnError, turnErrorText, TURN_ERR, RECOMMENDATION_COUNT } from "./engine.js";
import { sellerReplies } from "./seller-replies.js";
export async function runSimulationTurn(sim, { signal, onText, onReply, onSuggestions, onRecommendations, onEvaluation, onEvaluationError, recommendationCount = RECOMMENDATION_COUNT, shouldCompleteSuggestions = () => true } = {}) {
  if (signal?.aborted) throw turnError("cancelled", TURN_ERR.cancelled, { text: "" });
  const delivery = createReplyStream({ onText, signal });
  let evaluation = null, reply = null, suggestions = [], delivered = null, pendingEvaluation = null, followUp = null;
  const publishSuggestions = (items) => {
    suggestions = reply ? sellerReplies(items, reply.text).slice(0, recommendationCount) : items || [];
    if (!signal?.aborted && reply) onSuggestions?.(suggestions);
  };
  const settleEvaluation = (event) => {
    if (evaluation || signal?.aborted) return;
    if (event.stage === "evaluation") {
      evaluation = { status: "fulfilled", value: event.result };
      onEvaluation?.(event.result);
    } else {
      const error = turnError(event.code || "upstream_error", event.message || turnErrorText(event));
      evaluation = { status: "rejected", reason: error };
      onEvaluationError?.(error);
    }
  };
  const deliver = (text, incomplete = false) => {
    if (!delivered) {
      delivered = delivery.finish(text).then(() => {
        reply = { text, ai: true, incomplete };
        if (signal?.aborted) return;
        onReply?.(reply);
        if (suggestions.length) publishSuggestions(suggestions);
        if (pendingEvaluation) settleEvaluation(pendingEvaluation);
      });
      delivered.catch(() => {
      });
    }
    return delivered;
  };
  const recommend = async (result2) => {
    await delivered;
    suggestions = sellerReplies(result2.suggest, result2.text).slice(0, recommendationCount);
    let recommendationError = result2.recommendationError || null;
    if (!recommendationError && !result2.ended && suggestions.length < recommendationCount && shouldCompleteSuggestions()) {
      try {
        suggestions = await completeSuggestions(sim, result2.text, suggestions, { signal, onUpdate: publishSuggestions, recommendationCount });
      } catch (error) {
        if (signal?.aborted || error?.name === "AbortError" || error?.code === "cancelled") throw error;
        if (error?.suggestions?.length) suggestions = error.suggestions;
        recommendationError = error;
      }
    }
    if (!signal?.aborted) onRecommendations?.({ status: recommendationError ? "failed" : "done", suggestions, error: recommendationError });
    return { ...result2, suggest: suggestions };
  };
  const startFollowUp = (result2) => {
    if (!followUp) {
      followUp = recommend(result2);
      followUp.catch(() => {
      });
    }
    return followUp;
  };
  const onEvent = (event) => {
    if (signal?.aborted) return;
    if (event.stage === "reply") deliver(event.text, !!event.incomplete);
    else if (event.stage === "suggestions") publishSuggestions(event.suggestions);
    else if (event.stage === "evaluation" || event.stage === "evaluation_error") {
      if (reply) settleEvaluation(event);
      else pendingEvaluation = event;
    } else if (event.stage === "reply_done") startFollowUp(event.result);
  };
  let final;
  try {
    final = await customerTurn(sim, { signal, recommendationCount, onText: (text) => delivery.push(text), onEvent });
  } catch (error) {
    if (signal?.aborted || error?.name === "AbortError" || error?.code === "cancelled") {
      delivery.stop();
      throw turnError("cancelled", TURN_ERR.cancelled, { text: delivery.text });
    }
    if (delivered) await delivered.catch(() => {
    });
    if (signal?.aborted) throw turnError("cancelled", TURN_ERR.cancelled, { text: delivery.text });
    if (!reply || reply.incomplete) {
      delivery.stop();
      throw turnError(error?.code || "upstream_error", turnErrorText(error));
    }
    startFollowUp({ ...reply, suggest: suggestions });
  }
  if (final && !delivered) deliver(final.text);
  if (final) startFollowUp(final);
  let result;
  try {
    result = await followUp;
  } catch (error) {
    if (signal?.aborted || error?.name === "AbortError" || error?.code === "cancelled") throw turnError("cancelled", TURN_ERR.cancelled, { text: delivery.text });
    throw error;
  }
  if (final?.evaluation && !evaluation && reply) settleEvaluation(final.evaluation.status === "fulfilled" ? { stage: "evaluation", result: final.evaluation.value } : { stage: "evaluation_error", code: final.evaluation.code, message: final.evaluation.message });
  if (signal?.aborted) {
    const error = new Error("취소했어요.");
    error.code = "cancelled";
    throw error;
  }
  return { ...result, suggest: suggestions, evaluation };
}
