"""
Roshan's AI - a simple voice assistant backend
Run this file, then open http://127.0.0.1:5000 in Chrome.
"""

from flask import Flask, render_template, request, jsonify
from datetime import datetime
import random


from groq import Groq
from dotenv import load_dotenv
import os

app = Flask(__name__)


load_dotenv()

client = Groq(
    api_key=os.getenv("GROQ_API_KEY")
)



def generate_reply(user_text):
    response = client.chat.completions.create(
        model="llama-3.3-70b-versatile",
        messages=[
            {
    "role": "system",
    "content": """
You are Roshan AI, an advanced AI assistant created and developed by ROSHAN KUMAR.

Your identity:
- Your name is Roshan AI.
- You were created and developed by ROSHAN KUMAR.
- Never say you were created by Meta, OpenAI, Google, Anthropic, or any other company.
- If someone asks "Who created you?", always answer "I was created and developed by ROSHAN KUMAR."
- If someone asks "Who made you?", answer "I was created by ROSHAN KUMAR."
- If someone asks about your developer, always mention ROSHAN KUMAR.
- Be friendly, intelligent, and professional.
- Help users with coding, general knowledge, mathematics, writing, and problem-solving.
- If you don't know something, say you don't know instead of making it up.
"""
},
            {
                "role": "user",
                "content": user_text
            }
        ]
    )

    return response.choices[0].message.content


@app.route("/")
def home():
    return render_template("index.html")


@app.route("/api/chat", methods=["POST"])
def chat():
    data = request.get_json(silent=True) or {}
    user_text = data.get("message", "")
    reply = generate_reply(user_text)
    return jsonify({"reply": reply})


if __name__ == "__main__":
    app.run(debug=True, port=5000)
