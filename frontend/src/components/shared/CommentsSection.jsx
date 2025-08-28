import React, { useEffect, useState } from "react";
import axios from "axios";

// This component is now styled to match the chat-like interface from InnoCheckNext.jsx
const CommentsSection = ({ projectId, module, currentUserId, currentUserName }) => {
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState("");
  // Reply state is kept for displaying existing replies, but UI for creating new ones is removed for simplicity.
  const [replyingTo, setReplyingTo] = useState(null);
  const [replyContent, setReplyContent] = useState("");
  const [loading, setLoading] = useState(false);

  // Ref for the comments list, mirroring the InnoCheckNext implementation
  const commentsListRef = React.useRef(null);

  useEffect(() => {
    if (projectId && module && currentUserId) {
      fetchComments();
    }
  }, [projectId, module, currentUserId]);

  const fetchComments = async () => {
    try {
      const response = await axios.get(`/api/comments/${projectId}/${module}`, {
        params: { u_id: currentUserId }
      });

      // --- CHANGE 1: SORT THE DATA ---
      // Create a mutable copy and sort by date in ASCENDING order (oldest first)
      const commentsData = [...response.data];
      commentsData.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
      
      setComments(commentsData);
    } catch (error) {
      console.error("Error fetching comments:", error);
    }
  };

  const handleSubmitComment = async () => {
    // Guard clause remains the same, but the payload will be simplified
    if (!newComment.trim() || !currentUserId) return;
    
    setLoading(true);
    try {
      // The payload is simplified to match InnoCheckNext (backend handles user_name lookup)
      await axios.post("/api/comments", {
        project_id: projectId,
        u_id: currentUserId,
        module,
        content: newComment
      });
      
      setNewComment("");
      fetchComments(); // Re-fetch and re-sort all comments
    } catch (error) {
      console.error("Error posting comment:", error);
    } finally {
      setLoading(false);
    }
  };

  // The reply function is kept for potential future use but is not triggered by the new UI.
  const handleSubmitReply = async (parentId) => {
    if (!replyContent.trim() || !currentUserId) return;
    setLoading(true);
    try {
      await axios.post("/api/comments", {
        project_id: projectId,
        u_id: currentUserId,
        module,
        content: replyContent,
        parent_comment_id: parentId
      });
      setReplyContent("");
      setReplyingTo(null);
      fetchComments();
    } catch (error) {
      console.error("Error posting reply:", error);
    } finally {
      setLoading(false);
    }
  };

  // --- CHANGE 2: RESTRUCTURED AND RESTYLED JSX ---
  return (
    <div style={{ 
      display: 'flex', 
      flexDirection: 'column', 
      height: '100%', // Assumes the parent container provides a height
      backgroundColor: '#f8f9fa' 
    }}>
      
      {/* Comments List: Visually reversed to show newest at bottom */}
      <div 
        ref={commentsListRef}
        style={{ 
          flexGrow: 1, 
          overflowY: 'auto', 
          padding: '15px',
          display: 'flex', 
          flexDirection: 'column-reverse' 
        }}
      >
        {/* The mapping logic remains, but styles are updated */}
        {comments.length === 0 ? (
          <p style={{ textAlign: "center", color: "#999", paddingTop: '20px' }}>
            No comments yet. Start the discussion!
          </p>
        ) : (
          comments.map((comment) => (
            <div key={comment._id} style={{ marginBottom: "15px", flexShrink: 0 }}>
              <div style={{ backgroundColor: "#f1f1f1", padding: "10px 15px", borderRadius: "18px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                  <strong style={{ color: "#008CBF" }}>{comment.user_name}</strong>
                  <small style={{ color: "#999", fontSize: '11px' }}>
                    {new Date(comment.createdAt).toLocaleTimeString()}
                  </small>
                </div>
                <p style={{ margin: "0", color: "#333" }}>{comment.content}</p>
                
                {/* Displaying nested replies is kept */}
                {comment.replies && comment.replies.length > 0 && (
                   <div style={{ marginTop: "10px", marginLeft: "20px", borderLeft: '2px solid #ddd', paddingLeft: '10px' }}>
                     {comment.replies.map((reply) => (
                       <div key={reply._id} style={{ marginBottom: "5px" }}>
                         <strong style={{ fontSize: "14px", color: "#555" }}>{reply.user_name}</strong>
                         <p style={{ margin: 0, fontSize: "14px", color: "#555" }}>{reply.content}</p>
                       </div>
                     ))}
                   </div>
                 )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* New Comment Input Area at the bottom */}
      <div style={{ 
        padding: '15px', 
        borderTop: '1px solid #eee', 
        backgroundColor: '#f8f9fa',
        flexShrink: 0 
      }}>
        <textarea
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder="Type a message..."
          rows="2"
          style={{
            width: "100%",
            padding: "10px",
            border: "1px solid #ddd",
            borderRadius: "18px",
            resize: "none"
          }}
        />
        <button
          onClick={handleSubmitComment}
          disabled={loading || !newComment.trim()}
          style={{
            marginTop: "8px",
            width: "100%",
            padding: "10px 20px",
            backgroundColor: newComment.trim() ? "#008CBF" : "#ccc",
            color: "white",
            border: "none",
            borderRadius: "18px",
            cursor: newComment.trim() ? "pointer" : "not-allowed"
          }}
        >
          Send
        </button>
      </div>
    </div>
  );
};

export default CommentsSection;