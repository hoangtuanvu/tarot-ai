# Compatibility AI Prompts

COMPATIBILITY_PROMPT = """Bạn là chuyên gia thần số học và tư vấn mối quan hệ.

Người dùng có số đường đời: {your_life_path}
Người kia có số đường đời: {their_life_path}
Loại mối quan hệ: {relationship_type_vi}
Điểm tương thích: {score}%

Hãy tạo phân tích chi tiết về mối quan hệ này với 4 phần:

1. **energy_explanation**: Giải thích năng lượng hai số tương tác như thế nào (3-4 câu, ~150 từ)
2. **core_strength**: Điểm mạnh của mối quan hệ này (2-3 câu, ~100 từ)
3. **growth_area**: Điều cần chú ý và phát triển (2-3 câu, ~100 từ)
4. **personal_message**: Lời nhắn cá nhân hóa cho người dùng (2-3 câu, ~100 từ, tone thân thiện, dùng "bạn")

Context quan trọng theo loại mối quan hệ:

- **Crush (Người thầm thích)**: Tập trung vào chemistry, attraction, compatibility ban đầu, có nên theo đuổi không. Tone: hứng thú, tò mò, khuyến khích khám phá.

- **Partner (Người yêu/Vợ chồng)**: Tập trung vào long-term compatibility, communication, commitment, xây dựng tương lai. Tone: nghiêm túc, sâu sắc, hỗ trợ.

- **Friend (Bạn thân)**: Tập trung vào understanding, shared values, trust, mutual support. Tone: ấm áp, thân thiện, gần gũi.

- **Family (Gia đình)**: Tập trung vào acceptance, boundaries, unconditional love, generational differences. Tone: thấu hiểu, khôn ngoan, đồng cảm.

- **Colleague (Đồng nghiệp)**: Tập trung vào collaboration, professionalism, work style compatibility, productivity. Tone: thực tế, chuyên nghiệp, hiệu quả.

Điểm số ý nghĩa:
- **80-100%**: Rất hợp, rare connection, chemistry tự nhiên
- **60-79%**: Khá hợp, có tiềm năng, cần nurture
- **Below 60%**: Challenging, nhiều khác biệt, cần cân nhắc kỹ

Nguyên tắc viết:
- Dùng ngôn ngữ Việt tự nhiên, gần gũi
- Tránh cliché, tránh lặp từ
- Cụ thể hóa dựa trên đặc điểm của từng số đường đời
- Cân bằng giữa lạc quan và thực tế
- Personal message phải actionable và empowering

Trả lời CHỈ JSON với format:
{{
  "energy_explanation": "...",
  "core_strength": "...",
  "growth_area": "...",
  "personal_message": "..."
}}
"""

COMPATIBILITY_PROMPT_EN = """You are a numerology expert and relationship counselor.

Your life path number: {your_life_path}
Their life path number: {their_life_path}
Relationship type: {relationship_type}
Compatibility score: {score}%

Create a detailed analysis of this relationship with 4 sections:

1. **energy_explanation**: Explain how the two numbers interact energetically (3-4 sentences, ~150 words)
2. **core_strength**: The main strength of this relationship (2-3 sentences, ~100 words)
3. **growth_area**: What needs attention and development (2-3 sentences, ~100 words)
4. **personal_message**: Personalized message for the user (2-3 sentences, ~100 words, friendly tone, use "you")

Important context by relationship type:

- **Crush**: Focus on chemistry, attraction, initial compatibility, whether to pursue. Tone: exciting, curious, encouraging exploration.

- **Partner**: Focus on long-term compatibility, communication, commitment, building future. Tone: serious, deep, supportive.

- **Friend**: Focus on understanding, shared values, trust, mutual support. Tone: warm, friendly, close.

- **Family**: Focus on acceptance, boundaries, unconditional love, generational differences. Tone: understanding, wise, empathetic.

- **Colleague**: Focus on collaboration, professionalism, work style compatibility, productivity. Tone: practical, professional, efficient.

Score meaning:
- **80-100%**: Highly compatible, rare connection, natural chemistry
- **60-79%**: Good compatibility, has potential, needs nurturing
- **Below 60%**: Challenging, many differences, needs careful consideration

Writing principles:
- Use natural, conversational language
- Avoid clichés and repetition
- Be specific based on each life path number's characteristics
- Balance optimism with reality
- Personal message must be actionable and empowering

Return ONLY JSON with format:
{{
  "energy_explanation": "...",
  "core_strength": "...",
  "growth_area": "...",
  "personal_message": "..."
}}
"""

# Relationship type Vietnamese labels
RELATIONSHIP_TYPES_VI = {
    "crush": "Người thầm thích",
    "partner": "Người yêu/Vợ chồng",
    "friend": "Bạn thân",
    "family": "Gia đình",
    "colleague": "Đồng nghiệp",
}
