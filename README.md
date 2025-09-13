# Expense Management API

A minimal FastAPI application with Supabase integration for expense management, featuring image upload capabilities and expense tracking.

## Features

- **Image Upload**: Upload receipt images to Supabase storage
- **Expense Creation**: Create new expenses with optional receipt attachments
- **Resume Expense**: Resume expense creation process
- **RESTful API**: Full CRUD operations for expenses
- **Validation**: Input validation and error handling
- **Environment Configuration**: Secure configuration using environment variables

## API Endpoints

### Core Endpoints

- `GET /` - Health check endpoint
- `POST /upload-image` - Upload an image to Supabase storage
- `POST /expenses` - Create a new expense (with optional receipt upload)
- `POST /expenses/resume` - Resume expense creation process
- `GET /expenses/{expense_id}` - Get expense by ID
- `GET /expenses` - List all expenses

### API Documentation

Once the server is running, visit:
- **Swagger UI**: `http://localhost:8000/docs`
- **ReDoc**: `http://localhost:8000/redoc`

## Setup

### 1. Environment Configuration

Copy the example environment file and configure your Supabase credentials:

```bash
cp .env.example .env
```

Edit `.env` with your Supabase configuration:

```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_BUCKET=expense-receipts
```

### 2. Install Dependencies

```bash
pip install -e .
```

### 3. Run the Application

```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

Or using Python directly:

```bash
python3 main.py
```

The API will be available at `http://localhost:8000`

## Usage Examples

### Upload an Image

```bash
curl -X POST "http://localhost:8000/upload-image" \
  -H "accept: application/json" \
  -H "Content-Type: multipart/form-data" \
  -F "file=@receipt.jpg"
```

### Create an Expense

```bash
curl -X POST "http://localhost:8000/expenses" \
  -H "accept: application/json" \
  -H "Content-Type: multipart/form-data" \
  -F "amount=25.99" \
  -F "description=Lunch at restaurant" \
  -F "category=Food" \
  -F "receipt=@receipt.jpg"
```

### Resume Expense Creation

```bash
curl -X POST "http://localhost:8000/expenses/resume" \
  -H "accept: application/json" \
  -H "Content-Type: application/json" \
  -d '{
    "expense_id": "your-expense-id",
    "additional_notes": "Updated with additional information"
  }'
```

## Supabase Setup

1. Create a new Supabase project
2. Create a storage bucket named `expense-receipts` (or update the bucket name in your `.env`)
3. Set appropriate bucket policies for file uploads
4. Copy your project URL and anon key to the `.env` file

## Development

The application includes:

- **Input Validation**: File type and size validation for uploads
- **Error Handling**: Comprehensive error handling with meaningful messages
- **Type Safety**: Full Pydantic model validation
- **Security**: Environment-based configuration
- **Scalability**: Modular design for easy extension

## Notes

- The expense creation and resume endpoints are currently mocked implementations
- Image upload to Supabase is fully functional
- In-memory storage is used for expenses (replace with database in production)
- Maximum file size for uploads is 10MB
- Supported image formats: JPEG, PNG, GIF, WebP