# LIFEWISE AI

LIFEWISE AI is a Flask + SQLite starter web app for everyday organization, personal finance record-keeping, wellness check-ins, trusted contacts, environmental activity logs, and simple text utilities.

## Features in this starter

- Overview dashboard with summary cards
- Everyday task list with due dates, completion and deletion
- Income and expense records
- Wellness check-ins
- Trusted contact organizer
- Environmental activity log
- Rule-based LIFEWISE guide (not a live AI model)
- Basic text summarizer, word counter and text case converter
- Responsive layout for desktop and mobile

## Requirements

- Python 3.10 or newer
- Visual Studio Code
- Internet connection only if you want to load the optional Google Fonts; the app itself runs locally.

## Run in VS Code (Windows)

1. Download and extract the ZIP file.
2. Open VS Code.
3. Select **File → Open Folder** and choose the `LIFEWISE_AI` folder.
4. Open **Terminal → New Terminal**.
5. Create a virtual environment:

   ```powershell
   py -m venv .venv
   ```

6. Activate it:

   ```powershell
   .\.venv\Scripts\Activate.ps1
   ```

   If PowerShell blocks activation, you can use Command Prompt instead:

   ```cmd
   .venv\Scripts\activate.bat
   ```

7. Install Flask:

   ```powershell
   python -m pip install -r requirements.txt
   ```

8. Start the app:

   ```powershell
   python app.py
   ```

9. Open this address in your browser:

   `http://127.0.0.1:5000`

The SQLite database `lifewise.db` is created automatically the first time the app starts.

## Project structure

```text
LIFEWISE_AI/
├── app.py
├── requirements.txt
├── README.md
├── .gitignore
├── templates/
│   └── index.html
└── static/
    ├── style.css
    └── app.js
```

## Important limitations

- This is a local learning/demo starter, not a production service.
- It has no user accounts or multi-user access control yet. Anyone with access to this local app can view its local records.
- Do not enter passwords, bank/card details, government ID numbers, or highly sensitive personal information.
- The assistant uses simple built-in rules; it does not connect to an AI model.
- The text summarizer is a basic extractive demo and may miss important meaning.
- No background notifications, live location tracking, emergency dispatch, medical diagnosis, or financial advice are provided.
- Before public deployment, add authentication, authorization, CSRF protection, secure configuration, HTTPS, backups, input validation, rate limiting, and privacy controls. Review local laws and platform requirements.

## GitHub

Before pushing to GitHub, check that `lifewise.db`, `.env`, passwords, API keys and private information are not included. The `.gitignore` file excludes the local database and environment files.
