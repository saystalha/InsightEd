# InsightEd

InsightEd is a virtual classroom application for students, teachers and administrators. Students join live classes, teachers monitor attendance and class focus, and administrators manage enrollment. The focus indicator estimates alertness from visible facial movements. It cannot establish what someone understands or why they appear distracted.

## Application map

| Path | Purpose |
| --- | --- |
| `src/app` | Next.js App Router pages, API routes and classroom UI |
| `src/components` | Role dashboards, meeting reports, notifications and the teacher coach |
| `src/lib/classroom` | Presence, attendance and activity aggregation |
| `src/lib/drowsiness` | Face landmarks, feature extraction and browser inference |
| `src/models` | Mongoose data models |
| `public/models` | Face landmarker, Random Forest ONNX model and JSON metadata |
| `scripts` | Runtime asset setup, session bootstrap and Python coach |
| `scripts/validation` | Offline checks for head pose and feature calculation |

## Run locally

Use a current Node.js 22 LTS release with npm, Git, and MongoDB with transaction support. The optional voice coach uses Python and the packages pinned in `requirements.txt`. The original development environment used Python 3.14 on Windows.

1. Clone the repository and open a terminal at the repository root. Use a development database. Keep real student data, account exports and credentials out of Git.
2. Copy `.env.example` to `.env.local` only if that file does not exist. Set `MONGODB_URI` including the database name. Configure Google login and SMTP if required. Only assign `ADMIN_EMAIL` to a trusted existing account. Public registration is disabled. Request an account from the project administrator.
3. Install dependencies. The npm postinstall script copies browser runtime files into `public/ort`, `public/mediapipe` and `public/opencv`. Keep all four files under `public/models` available.

~~~powershell
npm ci
python -m venv .venv-assistant
.\.venv-assistant\Scripts\python.exe -m pip install -r requirements.txt
npm run build
npm start
~~~

On Linux, use `python3 -m venv .venv-assistant` and `.venv-assistant/bin/python -m pip install -r requirements.txt`. Open [localhost:3000](http://localhost:3000). The production start script tries to start the coach on loopback port 8766. The first transcription may download Whisper weights. For development, `npm run dev` starts Next.js alone. Run the coach separately with the virtual environment's Python and `scripts/insighted-coach.py` if needed.

Use the npm entry points. They generate a per-run session key. Restarting the server invalidates existing sessions. A temporary launcher that selects a separate demonstration database does not change the database used by a plain `npm start`.

## Classroom behavior

- The student browser runs MediaPipe, OpenCV and ONNX Runtime. The current configuration calibrates for 60 seconds, evaluates 30-second windows every 10 seconds and aggregates votes every 5 minutes. Missing evidence can produce an undetermined result.
- Attendance is based on connected time. The current threshold is 75%. Class focus uses determined activity votes. These measures describe different things.
- The optional teacher coach currently captures unmuted host audio on localhost. The Next.js API forwards clips to the Python service for transcription. When class focus drops, brief lecture context can be sent to Gemini. Avoid private information. Changing suggestions cycles through the available ideas.
- Keep the diagnostic endpoint `http://127.0.0.1:8766/check` private. The browser debug display is controlled by `DEBUG_MODE` in `src/lib/drowsiness/config.js`. Rebuild after changes.

## Verification

~~~powershell
npm run lint
node scripts/validation/test-head-pose.mjs
npm run build
~~~

The head pose test uses the checked-in `head_pose_reference.json`. Regenerating it with Python requires NumPy and OpenCV. The optional `node scripts/validation/test-features.mjs` also needs a local `scripts/validation/feature_validation_reference.json`, which is excluded from Git. Test a complete classroom with separate teacher and student profiles after changing media or attendance code.

## Before public hosting

Use HTTPS, review session and admin access, configure Google origins and email links before building, and test WebRTC across separate networks. Review TURN provisioning and the coach's localhost restriction before enabling remote voice processing. Keep the Python service private. Use isolated demonstration accounts for sample records and never use simulated classroom results as measured model performance.
