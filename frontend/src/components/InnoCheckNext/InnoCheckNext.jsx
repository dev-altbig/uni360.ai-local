import React, { useEffect, useState } from "react";
import axios from "axios";
import Navbar from "../HomePage/Navbar";
import ContentMainInno from "../ContentMainProvisio/ContentMainInno";
import AddMember from "../common/AddMember/AddMember"; // Import the reusable component
import './InnoCheckNext.css';

// Comments Component remains unchanged...
const CommentsSection = ({ projectId, module, currentUserId }) => {
  // ... (no changes to the existing CommentsSection component)
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState("");
  const [replyingTo, setReplyingTo] = useState(null);
  const [replyContent, setReplyContent] = useState("");
  const [loading, setLoading] = useState(false);
  
  const commentsListRef = React.useRef(null);

  useEffect(() => {
    if (projectId && module) {
      fetchComments();
    }
  }, [projectId, module]);

  const fetchComments = async () => {
    try {
      const response = await axios.get(`http://localhost:5000/api/comments/${projectId}/${module}`, {
        params: { u_id: currentUserId }
      });
      const commentsData = [...response.data];
      commentsData.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
      setComments(commentsData);
    } catch (error)      {
      console.error("Error fetching comments:", error);
    }
  };

  const handleSubmitComment = async () => {
    if (!newComment.trim()) return;
    setLoading(true);
    try {
      await axios.post("http://localhost:5000/api/comments", {
        project_id: projectId,
        u_id: currentUserId,
        module,
        content: newComment
      });
      setNewComment("");
      fetchComments(); 
    } catch (error) {
      console.error("Error posting comment:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitReply = async (parentId) => {
    if (!replyContent.trim()) return;
    setLoading(true);
    try {
      await axios.post("http://localhost:5000/api/comments", {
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

  return (
    <div className="chat-layout-wrapper">
      <div 
        ref={commentsListRef}
        className="chat-comments-list" 
        style={{ display: 'flex', flexDirection: 'column-reverse', overflowY: 'auto' }}
      >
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
      <div className="chat-input-area">
        <textarea
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder="Type a message..."
          rows="2"
          style={{
            width: "100%", padding: "10px", border: "1px solid #ddd",
            borderRadius: "18px", resize: "none"
          }}
        />
        <button
          onClick={handleSubmitComment}
          disabled={loading || !newComment.trim()}
          style={{
            marginTop: "8px", width: "100%", padding: "10px 20px",
            backgroundColor: newComment.trim() ? "#008CBF" : "#ccc",
            color: "white", border: "none", borderRadius: "18px",
            cursor: newComment.trim() ? "pointer" : "not-allowed"
          }}
        >
          Send
        </button>
      </div>
    </div>
  );
};


export default function InnoCheckNext() {
  const [projectData, setProjectData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [accessInfo, setAccessInfo] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [isChatOpen, setChatOpen] = useState(false);

  useEffect(() => {
    const userData = localStorage.getItem("user");
    const projectId = localStorage.getItem("project_id");
    const selectedProject = localStorage.getItem("selectedProject");

    if (!userData || (!projectId && !selectedProject)) {
      setError("User or Project ID not found in localStorage");
      setLoading(false);
      return;
    }
    const user = JSON.parse(userData);
    setCurrentUser(user);
    const u_id = user.id;
    const projectIdentifier = projectId || selectedProject;

    Promise.all([
      axios.get("http://localhost:5000/getProjectData", { params: { u_id, project_id: projectIdentifier } }),
      axios.get(`http://localhost:5000/api/project-access/${projectIdentifier}`, { params: { u_id } })
    ])
    .then(([projectResponse, accessResponse]) => {
      // Ensure members is always an array
      const data = projectResponse.data;
      if (!data.members) {
        data.members = [];
      }
      setProjectData(data);
      setAccessInfo(accessResponse.data);
      setLoading(false);
    })
    .catch((err) => {
      console.error("Error fetching data:", err);
      setError("Failed to fetch project data");
      setLoading(false);
    });
  }, []);

  // --- NEW: Handler to update state when members are added ---
  const handleMembersUpdated = (updatedMembers) => {
    setProjectData(prevData => ({
      ...prevData,
      members: updatedMembers,
    }));
  };

  const toggleChat = () => setChatOpen(prev => !prev);
  const closeChat = () => setChatOpen(false);

  return (
    <div>
      <Navbar />
      <div className="container-fluid new-padd">
        {loading && <p>Loading...</p>}
        {error && <p style={{ color: "red" }}>{error}</p>}
        {!loading && !error && projectData && (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: '20px', marginBottom: '15px' }}>
              <h5 className="dash-head" style={{ color: "rgb(0 140 191)", margin: 0 }}>
                Project ID - <b>{projectData.project_id}</b>
              </h5>
              {/* --- NEW: AddMember component used here --- */}
              {currentUser && (
                <AddMember
                  mode="direct"
                  projectId={projectData.project_id}
                  initialMembers={projectData.members}
                  onMembersUpdate={handleMembersUpdated}
                  currentUserId={currentUser.id}
                />
              )}
            </div>
            
            <p style={{ fontSize: "16px" }}>
              <b>1 - </b> Select contents of the Novelty Search Report
            </p>
            <div className="row">
              <div className="col-lg-12 col-md-12 col-sm-12">
                <ContentMainInno />
              </div>
            </div>
          </>
        )}
      </div>

      {/* --- Chatbot UI (unchanged) --- */}
      {projectData && currentUser && (
        <>
          <div className={`chat-window ${isChatOpen ? 'open' : ''}`}>
            <div className="chat-header">
              <h5><i className="bi bi-chat-dots-fill"></i> Discussion</h5>
              <button className="chat-close-btn" onClick={closeChat}>×</button>
            </div>
            <div className="chat-body">
              {isChatOpen && (
                <CommentsSection 
                  projectId={projectData.project_id}
                  module="innocheck"
                  currentUserId={currentUser.id}
                />
              )}
            </div>
          </div>
          <button className="chat-fab" onClick={toggleChat} aria-label="Toggle Chat">
             {isChatOpen ? <i className="bi bi-x-lg"></i> : <i className="bi bi-chat-dots-fill"></i>}
          </button>
        </>
      )}
    </div>
  );
}