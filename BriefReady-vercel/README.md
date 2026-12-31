# BriefReady
Turns a vague client request into an editable brief with source quotes. Flask + vanilla JS + Groq.

## Run it (Python 3.9+)
    cd backend
    python -m venv venv
    source venv/bin/activate          # Windows: venv\Scripts\activate
    pip install -r requirements.txt
    cp .env.example .env              # Windows: copy .env.example .env
    # put your key from https://console.groq.com/keys into .env
    python app.py

Open http://localhost:5000. Do not open index.html directly, because the API is served by Flask.

## Sample request
"I want a website for my clothing business. Customers should be able to see products and buy them online.
I also want payment options and an admin panel. It should look modern and work on phones."

## Notes
- GROQ_MODEL must be a model that supports strict structured outputs.
- Quotes not found in the input are flagged "Needs review".
- Edits live in the browser only; a refresh clears them.
- Before deploying publicly, use a production server and add rate limiting.
