import { useState } from "react";
import { summarizeCard } from "../../services/cardService.js";
import "./CardAISummary.css";

const MIN_COMMENTS = 2;

// Button + result box for the AI summary of the comment thread
function CardAISummary({ cardId, commentCount }) {
    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const canSummarize = commentCount >= MIN_COMMENTS;
    const isOutdated = result && result.commentCount !== commentCount;

    const handleSummarize = async () => {
        if (loading || !canSummarize) return;

        try {
            setLoading(true);
            setError("");
            const data = await summarizeCard(cardId);
            setResult(data);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="cd-ai">
            <div className="cd-row">
                <button
                    type="button"
                    className="cd-btn cd-ai-btn"
                    onClick={handleSummarize}
                    disabled={loading || !canSummarize}
                    title={canSummarize ? "Summarize this discussion with AI" : `Needs at least ${MIN_COMMENTS} comments`}
                >
                    {loading ? "Summarizing..." : result ? "✨ Summarize again" : "✨ Summarize comments"}
                </button>
                {!canSummarize && <span className="cd-muted">Add at least {MIN_COMMENTS} comments to summarize.</span>}
            </div>

            {error && <p className="cd-error" role="alert">{error}</p>}

            {result && (
                <div className="cd-ai-result" aria-live="polite">
                    <div className="cd-ai-head">
                        <strong>AI summary</strong>
                        <button type="button" className="cd-link" onClick={() => setResult(null)}>
                            Hide
                        </button>
                    </div>
                    <p className="cd-ai-text">{result.summary}</p>
                    <p className="cd-ai-foot">
                        Based on {result.commentCount} comments · {new Date(result.generatedAt).toLocaleTimeString()} · AI can
                        make mistakes
                    </p>
                    {isOutdated && (
                        <p className="cd-ai-outdated">Comments changed since this summary. Summarize again to update it.</p>
                    )}
                </div>
            )}
        </div>
    );
}

export default CardAISummary;
