# Planogram Generator Chatbot

A simple web-based chatbot that generates visual planograms using AI.

## Setup

1. **JWT Token**: Obtain a JWT token from your Open WebUI instance
   - The token is required for API authentication
   - Enter it in the JWT Token field before generating planograms

2. **Images Directory**: Place your product images in the `images/` folder
   - Add a `placeholder.jpg` for fallback
   - Name images to match product types: convert to lowercase, replace spaces with underscores, add .jpg
   - Example: "Coke 6-Pack Cans" → `coke_6-pack_cans.jpg`

2. **Open WebUI API**: Ensure your Ollama API is running at `http://localhost:8080`
   - The app uses the standard OpenAI API format with JWT authentication
   - Default model is set to `llama2` (change in `app.js` if needed)

3. **Run the Application**: Open `index.html` in a web browser
   - Or use a local server: `python -m http.server 8000`
   - Then visit: `http://localhost:8000`

## Usage

1. Enter your JWT token in the authentication field
2. Enter a prompt describing the planogram you want (e.g., "Create a 3-shelf grocery display with cereals on top, dairy in middle, and snacks on bottom")
3. Click "Generate Planogram"
4. The AI will return a JSON structure that gets rendered visually with your images

## Expected JSON Format

The API should return JSON in this structure:

```json
[
  {
    "shelf_number": 1,
    "width_used": 70.2,
    "width_available": 72,
    "products": [
      {
        "product_type": "Coke 6-Pack Cans",
        "facing_count": 6,
        "dimensions": {
          "width": 8.1,
          "height": 4.9
        }
      },
      {
        "product_type": "Energy Drink 8-Pack Bottles",
        "facing_count": 2,
        "dimensions": {
          "width": 10.8,
          "height": 9.5
        }
      }
    ]
  }
]
```

- `product_type` is converted to an image filename (spaces → underscores, lowercase, + .jpg)
- `facing_count` determines how many times the product image appears on the shelf
- `dimensions` are displayed in the text summary but don't affect image rendering

## Configuration

Edit `app.js` to change:
- `API_URL`: Your API endpoint (default: `http://localhost:8080/api/chat/completions`)
- `IMAGE_DIR`: Your images directory (default: `./images/`)
- Model name in the fetch request (default: `llama2`)
