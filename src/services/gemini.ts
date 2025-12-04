import { GoogleGenerativeAI } from "@google/generative-ai";

const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;

if (!API_KEY) {
    console.error("Missing Gemini API Key");
}

const genAI = new GoogleGenerativeAI(API_KEY);

export async function analyzeCV(text: string) {
    // Using the specific stable version of the Flash model
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    const prompt = `
    Eres un asistente de análisis de CV extremadamente preciso. Tu tarea es analizar el siguiente texto de CV y extraer información EXACTAMENTE como aparece.

    REGLAS CRÍTICAS - CUMPLIMIENTO OBLIGATORIO:
    
    1. **EXTRACCIÓN LITERAL DE HABILIDADES:**
       - SOLO extrae tecnologías, lenguajes y herramientas que estén EXPLÍCITAMENTE escritas en el texto del CV.
       - NO inventes, NO infiereas, NO agregues habilidades relacionadas.
       - Si el CV dice "React", incluye SOLO "React", NO agregues "React Native" o "Redux".
       - Si el CV dice "JavaScript", incluye SOLO "JavaScript", NO agregues "TypeScript" a menos que también esté escrito.
       - Si NO aparece "Inteligencia Artificial", "IA", "AI", "Machine Learning" o "ML" en el texto, NO lo incluyas.
       - Si NO aparece "Scraping", "Web Scraping" o "Data Scraping" en el texto, NO lo incluyas.
       - Si NO aparece "Railway", "Heroku", "AWS", "Azure", "GCP" en el texto, NO lo incluyas.
    
    2. **VERIFICACIÓN DOBLE:**
       - Antes de agregar una habilidad, busca la palabra EXACTA en el texto del CV.
       - Si no encuentras la palabra exacta, NO la incluyas.
    
    3. **IDIOMA:**
       - Mantén los nombres técnicos en su idioma original (React, JavaScript, PostgreSQL).
       - Los títulos de trabajo y resumen en español.
       - Nivel de experiencia: "Junior", "Semi-Senior" o "Senior".
    
    4. **UBICACIÓN:**
       - Extrae la ubicación SOLO si está mencionada explícitamente.
       - Si menciona "Perú" o ciudades peruanas, inclúyelas.

    Texto del CV:
    ${text}

    Estructura JSON de salida:
    {
      "skills": ["habilidad1", "habilidad2", ...],
      "experience_level": "Junior/Semi-Senior/Senior",
      "job_titles": ["título1", "título2"],
      "preferred_locations": ["ubicación1", "ubicación2"],
      "summary": "Resumen profesional breve"
    }
    
    Devuelve ÚNICAMENTE el objeto JSON, sin formato markdown, sin bloques de código.
  `;

    try {
        const result = await model.generateContent(prompt);
        const response = await result.response;
        const text = response.text();
        // Clean up potential markdown code blocks
        const jsonString = text.replace(/```json/g, '').replace(/```/g, '').trim();
        return JSON.parse(jsonString);
    } catch (error) {
        console.error("Error analyzing CV:", error);
        throw error;
    }
}

export async function getEmbedding(text: string) {
    const model = genAI.getGenerativeModel({ model: "embedding-001" });
    try {
        const result = await model.embedContent(text);
        return result.embedding.values;
    } catch (error) {
        console.error("Error generating embedding:", error);
        throw error;
    }
}
