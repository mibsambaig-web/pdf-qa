from flask import Flask, request, jsonify
from flask_cors import CORS
from dotenv import load_dotenv
import pypdf
import requests
import os

load_dotenv()
api_key = os.getenv("OPENROUTER_API_KEY")

app = Flask(__name__)
CORS(app)

def split_chunks(text, chunk_size=1000):
    words = text.split()
    chunks = []
    for i in range(0, len(words), chunk_size):
        chunk = " ".join(words[i:i+chunk_size])
        chunks.append(chunk)
    return chunks

def find_relevant_chunks(chunks, question, n=3):
    question_words = set(question.lower().split())
    scored = []
    for chunk in chunks:
        chunk_words = set(chunk.lower().split())
        score = len(question_words & chunk_words)
        scored.append((score, chunk))
    scored.sort(reverse=True)
    return [chunk for _, chunk in scored[:n]]

pdf_chunks = []

@app.route("/upload", methods=["POST"])
def upload():
    global pdf_chunks
    file = request.files["pdf"]
    reader = pypdf.PdfReader(file)
    text = ""
    for page in reader.pages:
        text += page.extract_text()
    pdf_chunks = split_chunks(text)
    return jsonify({"message": f"PDF loaded with {len(pdf_chunks)} chunks"})

@app.route("/ask", methods=["POST"])
def ask():
    question = request.json["question"]
    relevant = find_relevant_chunks(pdf_chunks, question)
    context = "\n\n".join(relevant)


    response = requests.post(
        "https://openrouter.ai/api/v1/chat/completions",
        headers={"Authorization": f"Bearer {api_key}"},
        json={
            "model": "openrouter/free",
            "messages": [
                {"role": "system", "content": f"You have been given text extracted from a PDF. Answer the user's question using ONLY this text. Do not say you cannot see attachments — the text is right here:\n\n{context}"},
                {"role": "user", "content": question}
            ]
        }
    )        


    answer = response.json()["choices"][0]["message"]["content"]
    return jsonify({"answer": answer})

if __name__ == "__main__":
    app.run(debug=True, port=5001)    