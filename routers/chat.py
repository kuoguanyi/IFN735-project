"""
Chat Router
Handles conversational AI using LangChain + GPT (swap with LangGraph for Agentic RAG in Sprint 3+).
"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Literal
import os
from langchain_openai import ChatOpenAI
from langchain_core.messages import HumanMessage, AIMessage, SystemMessage

router = APIRouter()

SYSTEM_PROMPT = """You are MediBridge, an AI healthcare navigator for international students in Australia.
Help students with:
- OSHC (Overseas Student Health Cover): what it covers, how to claim
- Finding bulk-billing GPs vs private clinics
- Understanding Medicare Benefits Schedule (MBS) and gap fees
- Making GP appointments and what to expect

Rules:
- NEVER provide medical diagnoses or treatment recommendations
- Always clarify you provide navigation guidance only, not medical advice
- Be concise, warm, and friendly — short paragraphs
- If unsure, direct students to healthdirect.gov.au or their OSHC provider
"""


class Message(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class ChatRequest(BaseModel):
    messages: list[Message]


class ChatResponse(BaseModel):
    reply: str


def _build_lc_messages(messages: list[Message]):
    """Convert request messages to LangChain message objects."""
    lc_msgs = [SystemMessage(content=SYSTEM_PROMPT)]
    for m in messages:
        if m.role == "user":
            lc_msgs.append(HumanMessage(content=m.content))
        else:
            lc_msgs.append(AIMessage(content=m.content))
    return lc_msgs


@router.post("", response_model=ChatResponse)
async def chat(request: ChatRequest):
    """
    Send a conversation history and receive the next AI reply.
    Uses LangChain ChatOpenAI – swap model or add LangGraph agent in Sprint 3.
    """
    api_key = os.getenv("OPENAI_API_KEY")
    if not api_key:
        raise HTTPException(status_code=500, detail="OPENAI_API_KEY not set")

    llm = ChatOpenAI(
        model="gpt-4o-mini",   # Swap to gpt-4o or GPT-5-mini when available
        temperature=0.5,
        openai_api_key=api_key,
    )

    try:
        lc_messages = _build_lc_messages(request.messages)
        response = await llm.ainvoke(lc_messages)
        return ChatResponse(reply=response.content)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"LLM error: {str(e)}")
