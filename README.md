# AI-Powered Expense Management

Full-stack expense management application with AI-powered receipt processing using CrewAI flows, FastAPI backend, React frontend, and Supabase integration.

## Features

- **AI Receipt Processing**: Upload receipt images and automatically extract expense details using AI
- **React Frontend**: Modern web interface for expense management
- **Full CRUD Operations**: Create, read, update, and delete expenses
- **Supabase Integration**: Cloud database and file storage
- **CrewAI Flows**: AI workflow for intelligent receipt processing

## API Endpoints

- `POST /upload` - Upload receipt image to Supabase storage
- `POST /expenses` - Create expense from receipt image using AI processing
- `GET /expenses` - List all expenses
- `GET /expenses/{id}` - Get expense by ID
- `POST /expenses/{id}` - Update/confirm expense
- `PUT /expenses/{id}` - Edit expense
- `DELETE /expenses/{id}` - Delete expense

## Setup

### Environment Configuration

Copy `.env.example` to `.env` and configure:

```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
SUPABASE_BUCKET=expense-receipts
OPENAI_API_KEY=your_openai_api_key
```

### Install Dependencies

```bash
# Backend
pip install -e .

# Frontend
cd ui && npm install
```

### Run the Application

```bash
# Backend
python main.py

# Frontend (in separate terminal)
cd ui && npm run dev
```

Visit `http://localhost:8000` for the full application.

## Supabase Setup

1. Create new Supabase project
2. Create `expense-receipts` storage bucket
3. Create `expenses` table with appropriate schema
4. Set bucket policies for file uploads