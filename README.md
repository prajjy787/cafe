🍔 BurgerRoad Cafe Website
A modern, responsive website for BurgerRoad Cafe, built using React and Firebase.
________________________________________
✨ Features
•	Welcome Popup: Auto-changing image gallery highlighting menu categories
•	Homepage: Displays special dishes and popular menu items
•	Menu Page: Full menu browsing with category filters
•	Shopping Cart: Add/remove items and manage quantities
•	Checkout System: Complete order form for customer details
•	Order Management: Orders saved to Firebase Firestore
•	Cart Icon: Floating cart with live item count
•	Cart Persistence: Cart data stored in localStorage
•	Authentication: Firebase Anonymous Sign-in (Guest access)
•	Firebase Integration: Real-time Firestore database
•	Responsive Design: Works flawlessly on desktop, tablet, and mobile



🚀 Getting Started
🪜 STEP 1: Install Node.js
1.	Visit the official site: https://nodejs.org
2.	Download and install the LTS (Long-Term Support) version
3.	Verify installation by running the following commands in your terminal:
         #node -v
         #npm –v


🪜 STEP 2: Create a New React App
1.	Open your terminal or command prompt.
2.	Run the following commands:
                  # npx create-react-app burgerroad-cafe
                  # cd burgerroad-café

3.	Start the development server to confirm React is working:
                    #npm start

🪜 STEP 3: Install Required Packages
We’ll use Firebase as the backend and React Router for navigation
                #npm install firebase react-router-dom

🪜 STEP 4: (Optional but Recommended)
Install Bootstrap for responsive layout and modern styling.
                  #npm install bootstrap

*********Import Bootstrap in your src/index.js file:
        #import 'bootstrap/dist/css/bootstrap.min.css'

🪜 STEP 5: Firebase Setup
IMPORTANT: Before running the app, configure Firebase.
1.	Go to Firebase Console
2.	Create a new project (e.g., BurgerRoad Cafe)
3.	Enable Anonymous Authentication under “Authentication → Sign-in method”
4.	Create a Firestore Database
o	Choose “Start in test mode”
o	Select your region (e.g., asia-south1)
5.	Copy your Firebase config and paste it into src/config/firebase.js
6.	Add sample data to Firestore collections:
o	menuItems
o	specialDishes
💡 See the detailed guide in FIREBASE_SETUP.md for full setup and sample data.


________________________________________
🪜 STEP 6: Run the Application
         # npm start



Your project will open at:
👉 http://localhost:3000
________________________________________
📁 Project Structure
burgerroad-cafe/
├── src/
│   ├── components/
│   │   ├── Auth.js          # Authentication
│   │   ├── Homepage.js      # Main homepage
│   │   ├── MenuPage.js      # Menu browsing page
│   │   ├── Popup.js         # Welcome popup
│   │   └── *.css            # Styles for each component
│   ├── config/
│   │   └── firebase.js      # Firebase setup
│   ├── App.js               # Main app routes
│   └── index.js             # Entry point
├── FIREBASE_SETUP.md        # Firebase configuration guide
└── README.md                # Project documentation

🔥 Firebase Collections
menuItems Collection
{
  "name": "Cheese Burger",
  "description": "Juicy beef burger with melted cheese",
  "price": "250",
  "category": "burger",
  "image": "https://example.com/burger.jpg"
}
specialDishes Collection
{
  "name": "Classic Combo",
  "description": "Burger, fries, and drink combo",
  "price": "499",
  "image": "https://example.com/combo.jpg"
}

