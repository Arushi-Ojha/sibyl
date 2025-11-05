import React, { useState, useEffect } from 'react';
import ErrorComponent from './error.jsx'; // <-- 1. IMPORT YOUR ERROR COMPONENT

// Main application component
export default function App() {
  const [searchTerm, setSearchTerm] = useState('');
  const [questions, setQuestions] = useState([]); // { id, text, options, answer }
  const [recipe, setRecipe] = useState(null); // The final recipe object
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [currentStep, setCurrentStep] = useState('search'); // 'search', 'questions', 'recipe'

  // --- API Configuration ---
  // Per instructions, leave as-is for this model
  const apiKey = import.meta.env.VITE_API_KEY;
  const genAiModel = "gemini-2.5-flash-preview-09-2025";
  const apiUrl = `https://generativanguage.googleapis.com/v1beta/models/${genAiModel}:generateContent?key=${apiKey}`;

  // --- Schemas for AI Responses ---
  const questionsSchema = {
    type: "ARRAY",
    items: {
      type: "OBJECT",
      properties: {
        id: { type: "NUMBER" },
        text: { type: "STRING" },
        options: { type: "ARRAY", items: { type: "STRING" } },
      },
      required: ["id", "text", "options"]
    }
  };

  const recipeSchema = {
    type: "OBJECT",
    properties: {
      recipeName: { type: "STRING" },
      steps: { type: "ARRAY", items: { type: "STRING" } },
      duration: { type: "STRING" },
      ingredients: { type: "ARRAY", items: { type: "STRING" } },
      origin: { type: "STRING" },
      accuracy: { type: "NUMBER" },
    },
    required: ["recipeName", "steps", "duration", "ingredients", "origin", "accuracy"]
  };

  // --- API Call Function ---
  const callGeminiAPI = async (payload) => {
    setIsLoading(true);
    setError(null);
    let retries = 3;
    let delay = 1000;

    while (retries > 0) {
      try {
        const response = await fetch(apiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          // Do not log retry attempts as errors in the console
          if (response.status === 429 || response.status >= 500) {
            // Retryable errors
          } else {
            // Non-retryable error
            throw new Error(`HTTP error! status: ${response.status}`);
          }
        }

        const result = await response.json();
        const candidate = result.candidates?.[0];

        if (candidate && candidate.content?.parts?.[0]?.text) {
          setIsLoading(false);
          return candidate.content.parts[0].text;
        } else {
            // This might be a retryable state if the response is empty but ok
          if (!result.candidates) {
            // throw new Error("Invalid response structure from API. Retrying...");
          } else {
            // If it has candidates but no text, it's a valid (but empty) response or block
            setIsLoading(false);
            if (result.candidates[0]?.finishReason === "SAFETY") {
              throw new Error("Content was blocked due to safety settings.");
            }
            return null; // Or handle as empty response
          }
        }

      } catch (e) {
        // console.error(e); // Avoid logging retry errors
        retries--;
        if (retries === 0) {
          // THIS IS WHERE THE ERROR STATE IS SET
          setError(`API request failed after multiple attempts. Please try again.`);
          setIsLoading(false);
          return null;
        }
        await new Promise(res => setTimeout(res, delay));
        delay *= 2; // Exponential backoff
      }
    }
  };

  // --- Step 1: Handle Initial Search (Fetch Questions) ---
  const handleSearch = async () => {
    const systemPrompt = "You are a recipe assistant. The user is searching for a recipe. Ask 3-4 clarifying questions to narrow down their search. Provide 2-4 short, one-word or two-word options for each question. Return a JSON array of objects, each with 'id', 'text', and 'options' (an array of strings).";
    const userQuery = `User searched for: "${searchTerm}". Generate clarifying questions.`;

    const payload = {
      contents: [{ parts: [{ text: userQuery }] }],
      systemInstruction: { parts: [{ text: systemPrompt }] },
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: questionsSchema,
      },
    };

    const jsonString = await callGeminiAPI(payload);
    if (jsonString) {
      try {
        const parsedQuestions = JSON.parse(jsonString);
        // Add an 'answer' field to each question for state tracking
        setQuestions(parsedQuestions.map(q => ({ ...q, answer: null })));
        setCurrentStep('questions');
      } catch (e) {
        // THIS ALSO SETS THE ERROR STATE
        setError(`Failed to parse AI-generated questions: ${e.message}`);
      }
    }
  };

  // --- Step 2: Handle Answering Questions ---
  const handleQuestionAnswer = (questionId, answer) => {
    setQuestions(prevQuestions =>
      prevQuestions.map(q =>
        q.id === questionId ? { ...q, answer: answer } : q
      )
    );
  };

  // --- Step 3: Handle Final Recipe Fetch ---
  const handleGetRecipe = async () => {
    const preferences = questions.map(q => ({
      question: q.text,
      answer: q.answer
    }));
    
    // Construct a placeholder image URL using the search term
    const placeholderText = encodeURIComponent(searchTerm);
    const placeholderUrl = `https://placehold.co/600x400/FFDDF4/000000?text=${placeholderText}`;

    const systemPrompt = `You are a master chef. Generate a detailed recipe based on the user's request and preferences. Return a single JSON object with keys: 'recipeName', 'steps' (array of strings), 'duration' (string, e.g., '30 MINS'), 'ingredients' (array of strings), 'imageUrl' (string, use this exact URL: '${placeholderUrl}'), 'origin' (string, e.g., 'Indo-Chinese'), 'accuracy' (number between 90 and 99).`;
    const userQuery = `Recipe for: "${searchTerm}". Preferences: ${JSON.stringify(preferences)}. Generate the recipe.`;

    const payload = {
      contents: [{ parts: [{ text: userQuery }] }],
      systemInstruction: { parts: [{ text: systemPrompt }] },
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: recipeSchema,
      },
    };

    const jsonString = await callGeminiAPI(payload);
    if (jsonString) {
      try {
        const parsedRecipe = JSON.parse(jsonString);
        setRecipe(parsedRecipe);
        setCurrentStep('recipe');
      } catch (e) {
        // THIS ALSO SETS THE ERROR STATE
        setError(`Failed to parse AI-generated recipe: ${e.message}`);
      }
    }
  };

  // --- Helper & Reset Functions ---
  const allQuestionsAnswered = () => {
    if (questions.length === 0) return false;
    return questions.every(q => q.answer !== null);
  };

  const resetSearch = () => {
    setSearchTerm('');
    setQuestions([]);
    setRecipe(null);
    setError(null);
    setCurrentStep('search');
  };

  // --- Render Logic ---

  const renderSearchBar = () => (
    <div className="search-container">
      <h1>SIBYL - COOKING ASSISTANT</h1>
      <input
        type="text"
        className="search-input"
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        placeholder="what are you craving for today?"
        onKeyPress={(e) => e.key === 'Enter' && searchTerm && handleSearch()}
      />
      <button 
        className="search-btn" 
        onClick={handleSearch} 
        disabled={isLoading || !searchTerm}
      >
        {isLoading ? 'Searching...' : 'Search'}
      </button>
    </div>
  );

  const renderQuestions = () => (
    <div className="questions-container">
      <h2>This helps us get specific results"{searchTerm}":</h2>
      {questions.map(q => (
        <div key={q.id} className="question-block">
          <p>{q.text}</p>
          <div className="question-options">
            {q.options.map(option => (
              <label key={option}>
                <input
                  type="radio"
                  name={`question-${q.id}`}
                  value={option}
                  checked={q.answer === option}
                  onChange={() => handleQuestionAnswer(q.id, option)}
                />
                <span>{option}</span>
              </label>
            ))}
          </div>
        </div>
      ))}
      <button 
        className="recipe-btn" 
        onClick={handleGetRecipe} 
        disabled={isLoading || !allQuestionsAnswered()}
      >
        {isLoading ? 'Cooking...' : 'Get Recipe'}
      </button>
    </div>
  );

  const renderRecipe = () => (
    <div className="recipe-container">
      <div className="recipe-header">
        <h2 className="recipe-title">{recipe.recipeName}</h2>
        <button className="cook-more-btn" onClick={resetSearch}>Cook More!</button>
      </div>

      <div className="recipe-meta">
        <div className="meta-item">
          <span className="meta-label">Country of Origin:</span>
          <span className="meta-value">{recipe.origin}</span>
        </div>
        <div className="meta-item">
          <span className="meta-label">Cooking Duration:</span>
          <span className="meta-value">{recipe.duration}</span>
        </div>
        <div className="meta-item-accuracy">
          <span className="meta-label">Result Accuracy:</span>
          <div className="accuracy-bar-container">
            <div 
              className="accuracy-bar" 
              style={{ width: `${recipe.accuracy || 90}%` }}
            ></div>
          </div>
          <span className="meta-value accuracy-percent">{recipe.accuracy || 90}%</span>
        </div>
      </div>
      
      
      <div className="recipe-body">
        <div className="ingredients-list">
          <h3>Ingredients:</h3>
          <ul>
            {recipe.ingredients.map((ing, index) => (
              <li key={index}>{ing}</li>
            ))}
          </ul>
        </div>

        <div className="steps-list">
          <h3>Steps:</h3>
          <ol>
            {recipe.steps.map((step, index) => (
              <li key={index}>{step}</li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );

  // --- 2. MAIN RETURN BLOCK MODIFIED ---
  return (
    <div className="app-container">
      
      {/* This is the new logic. It prioritizes the UI state:
        1. Show Error (if error is not null)
        2. Show Loader (if no error, but isLoading is true)
        3. Show Content (if no error and not loading)
      */}
      
      {error ? (
        <ErrorComponent />
      ) : isLoading ? (
        <div className="loader-container">
          <div className="loader"></div>
        </div>
      ) : (
        <>
          {/* Show the correct step based on app state */}
          {currentStep === 'search' && renderSearchBar()}
          {currentStep === 'questions' && renderQuestions()}
          {currentStep === 'recipe' && recipe && renderRecipe()}
        </>
      )}
      
    </div>
  );
}