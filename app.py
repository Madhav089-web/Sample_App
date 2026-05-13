import os
import random
from flask import Flask, render_template, request, jsonify, redirect, url_for, session, flash
from models import db, bcrypt, User, Order

from groq import Groq
import json
import re

app = Flask(__name__)
app.config['SECRET_KEY'] = 'super-secret-key-for-prototype'
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///fashion_db.sqlite'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

GROQ_API_KEY = os.getenv('GROQ_API_KEY', 'your-groq-api-key-here')
groq_client = Groq(api_key=GROQ_API_KEY)

db.init_app(app)
bcrypt.init_app(app)

with app.app_context():
    db.create_all()

def get_ai_design_params(prompt):
    """Call Groq to get structured fashion parameters."""
    system_prompt = (
        "Convert the following clothing design prompt into structured JSON with fields: "
        "type (e.g., hoodie, tshirt, jacket, dress), "
        "color (css color name or hex), "
        "pattern (e.g., solid, stripes, neon, futuristic), "
        "fit (e.g., oversized, slim, regular), "
        "sleeve_length (e.g., long, short, sleeveless). "
        "Return ONLY JSON. No explanations. No extra text."
    )
    
    try:
        completion = groq_client.chat.completions.create(
            model="llama3-8b-8192",
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": f"User prompt: {prompt}"}
            ],
            temperature=0.7,
            response_format={"type": "json_object"}
        )
        content = completion.choices[0].message.content
        print(f"DEBUG: Groq Response Content: {content}")
        # Clean up any potential markdown formatting
        content = re.sub(r'```json\s*|\s*```', '', content).strip()
        return json.loads(content)
    except Exception as e:
        print(f"Groq Error: {e}")
        # Fallback to random if API fails
        return {
            "type": "tshirt",
            "color": "black",
            "pattern": "solid",
            "fit": "regular",
            "sleeve_length": "short"
        }

# Decorator for protected routes
def login_required(f):
    from functools import wraps
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if 'user_id' not in session:
            return redirect(url_for('login'))
        return f(*args, **kwargs)
    return decorated_function

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/signup', methods=['GET', 'POST'])
def signup():
    if request.method == 'POST':
        name = request.form.get('name')
        email = request.form.get('email')
        password = request.form.get('password')

        user_exists = User.query.filter_by(email=email).first()
        if user_exists:
            flash('Email already registered', 'error')
            return redirect(url_for('signup'))

        new_user = User(name=name, email=email)
        new_user.set_password(password)
        db.session.add(new_user)
        db.session.commit()
        
        flash('Account created successfully. Please log in.', 'success')
        return redirect(url_for('login'))
        
    return render_template('signup.html')

@app.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'POST':
        email = request.form.get('email')
        password = request.form.get('password')
        
        user = User.query.filter_by(email=email).first()
        if user and user.check_password(password):
            session['user_id'] = user.id
            session['user_name'] = user.name
            session['history'] = [] # Initialize history
            return redirect(url_for('dashboard'))
        else:
            flash('Invalid email or password', 'error')
            
    return render_template('login.html')

@app.route('/logout')
def logout():
    session.clear()
    return redirect(url_for('index'))

@app.route('/dashboard')
@login_required
def dashboard():
    return render_template('dashboard.html', user_name=session.get('user_name'), history=session.get('history', []))

# Updated AI Endpoint with Groq
@app.route('/generate-design', methods=['POST'])
@login_required
def generate_design():
    data = request.json
    prompt = data.get('prompt', '')
    
    # Get structured params from Groq
    ai_params = get_ai_design_params(prompt)
    
    # Fake confidence score
    confidence = random.randint(90, 98)
    
    # Map AI params to a visual representation (placeholder images)
    # We can use different unsplash categories based on 'type'
    type_map = {
        'hoodie': 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&q=80&w=400',
        'tshirt': 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&q=80&w=400',
        'jacket': 'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&q=80&w=400',
        'dress': 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&q=80&w=400'
    }
    image_url = type_map.get(ai_params.get('type', 'tshirt'), type_map['tshirt'])

    # Add to history
    history = session.get('history', [])
    history.insert(0, {
        'prompt': prompt,
        'params': ai_params,
        'image': image_url
    })
    session['history'] = history[:5] # Keep last 5
    session.modified = True
    
    return jsonify({
        'success': True,
        'image_url': image_url,
        'params': ai_params,
        'confidence': confidence,
        'message': 'Design generated by Groq AI.'
    })

@app.route('/edit-design', methods=['POST'])
@login_required
def edit_design():
    data = request.json
    edit_prompt = data.get('edit_prompt', '')
    
    import time
    time.sleep(1)
    
    # Return a slightly altered version
    return jsonify({
        'success': True,
        'message': f'Design updated: Applied "{edit_prompt}"',
        'metadata_update': {
            'fabric': 'Modified ' + random.choice(['Silk', 'Cotton', 'Mesh'])
        }
    })

@app.route('/place-order', methods=['POST'])
@login_required
def place_order():
    data = request.json
    design_prompt = data.get('design_prompt', 'Custom Design')
    size = data.get('size', 'M')
    quantity = int(data.get('quantity', 1))
    price = float(data.get('price', 150.0)) * quantity
    
    order = Order(
        user_id=session['user_id'],
        design_prompt=design_prompt,
        size=size,
        quantity=quantity,
        price=price
    )
    db.session.add(order)
    db.session.commit()
    
    return jsonify({
        'success': True,
        'message': 'Order placed successfully!',
        'order_id': order.id
    })

if __name__ == '__main__':
    app.run(debug=True, port=5000)
