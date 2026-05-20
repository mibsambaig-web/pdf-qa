import { useState } from "react";
import "./App.css";

function App() {
  const [file, setFile] = useState(null);
  const [uploaded, setUploaded] = useState(false);
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  const uploadPDF = async () => {
    if (!file) return;
    setUploading(true);
    const formData = new FormData();
    formData.append("pdf", file);

    const response = await fetch("http://localhost:5001/upload", {
      method: "POST",
      body: formData,
    });

    const data = await response.json();
    setUploaded(true);
    setUploading(false);
    setMessages([{ role: "assistant", content: `✅ ${data.message}. Ask me anything about it!` }]);
  };

  const askQuestion = async () => {
    if (!question.trim()) return;
    const userMsg = { role: "user", content: question };
    setMessages((prev) => [...prev, userMsg]);
    setQuestion("");
    setLoading(true);

    const response = await fetch("http://localhost:5001/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question }),
    });

    const data = await response.json();
    setMessages((prev) => [...prev, { role: "assistant", content: data.answer }]);
    setLoading(false);
  };

  return (
    <div className="wrapper">
      <div className="container">
        <div className="header">
          <span className="icon">📄</span>
          <div>
            <div className="title">PDF Q&A</div>
            <div className="subtitle">Upload a PDF and ask questions</div>
          </div>
        </div>

        {!uploaded ? (
          <div className="upload-area">
            <input
              type="file"
              accept=".pdf"
              onChange={(e) => setFile(e.target.files[0])}
            />
            {file && (
              <button onClick={uploadPDF} disabled={uploading}>
                {uploading ? "Uploading..." : "Upload PDF"}
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="messages">
              {messages.map((msg, i) => (
                <div key={i} className={`message ${msg.role}`}>
                  <div className="bubble">{msg.content}</div>
                </div>
              ))}
              {loading && (
                <div className="message assistant">
                  <div className="bubble">Thinking...</div>
                </div>
              )}
            </div>
            <div className="input-row">
              <input
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && askQuestion()}
                placeholder="Ask a question about the PDF..."
              />
              <button onClick={askQuestion}>Ask</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default App;