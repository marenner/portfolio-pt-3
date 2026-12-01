/*
 * Import the express module
 * ES modules syntax allows us to use import/export 
 * like in modern JavaScript and React applications
 */
import express from 'express';

// Import mySQL
import mysql2 from 'mysql2';

// Import .env
import dotenv from 'dotenv';
dotenv.config();

// Create an instance of an Express application
const app = express();

app.set('view engine', 'ejs');

// Create a connection pool
const pool = mysql2.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT
}).promise();

// Import express-session
// express-session lets the server "remember" users between requests
import session from 'express-session';

// Import server-side validation function
import {validateForm} from './validation.js'; 

// Define the port number where our server will listen
const PORT = 3002;

app.use(express.static('public'));

// Add "middleware" to allow the app to parse form data
// Access form data through req.body
app.use(express.urlencoded({extended: true}));
 
/* ==================== SESSION MIDDLEWARE ====================
 * A SESSION lets the server remember a user between requests.
 * After this runs, every route can read and write req.session.
 *
 * secret:            Used to sign the session cookie (from .env)
 * resave:            false = don't re-save sessions that didn't change
 * saveUninitialized: false = don't create a session until we store
 *                    something in it (like loggedIn = true)
 * cookie.maxAge:     How long the login lasts, in milliseconds
 *                    (1000 ms * 60 sec * 60 min = 1 hour)
 */
app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 1000 * 60 * 60 }
}));

/* ==================== requireLogin MIDDLEWARE ====================
 * Middleware is a function that runs BETWEEN the request arriving
 * and the route handler running. It receives three parameters:
 *   req  - the request
 *   res  - the response
 *   next - a function that says "OK, continue to the route"
 *
 * If the user is logged in, we call next() to let them through.
 * If not, we redirect them to the login page instead.
 */
function requireLogin(req, res, next) {
    if (req.session.loggedIn) {
        next();
    } else {
        res.redirect('/login');
    }
}

/*
 * Define the root path ('/')
 * When someone visits our website's home page, this 
 * anonymous function will execute.
 * req: contains information about the incoming request
 * res: allows us to send back a response to the client
 */
app.get('/', (req, res) => {
  res.render('home');
});

app.get('/contact', (req, res) => {
  res.render('contact', { errors: null });
});

app.post('/submit', async(req, res) => {

    // Create a JSON object to store submission data
    const submit = req.body;
    // Add timestamp
    submit['timestamp'] = new Date();
    //If mailing list is not checked, set value to "No"

    // Validate the data on the *server*
    const valid = validateForm(submit);
    if (!valid.isValid) {
        console.log(valid);
        res.render('contact', { errors: valid.errors });
        return;
    }

    if (submit['mailingList'] === null || submit['mailingList'] === undefined) {
      submit['mailingList'] = 'No';
    }

    // Define an SQL query to INSERT new order
    const sql = `INSERT INTO contacts 
                (fname, lname, email, linkedin, title, company,
                meeting, meetingFill, mailingList, format, message, timestamp)
                VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`

    // Create an array of parameters from order data
    const params = [
        submit.fname,
        submit.lname,
        submit.email,
        submit.linked,
        submit.job,
        submit.comp,
        submit.meet,
        submit.fill,
        submit.mailingList,
        submit.form,
        submit.mess,
        submit.timestamp
    ];

    try {
        // Execute the query
        const [result] = await pool.execute(sql, params);

        // Get the id from the newly inserted row
        submit.id = result.insertId;

        // Display confirmation page
        res.render('confirm', {submit});
    } catch (err) {
        console.error('Database error: ', err);
        res.status(500).sendStatus('Database error occurred.');
    }
});

// Display the login page - http://localhost:3000/login
// We pass error: null because there is no error yet.
// login.ejs checks "if (error)", so error must always be defined.
app.get('/login', (req, res) => {
    res.render('login', { error: null });
});

// Process the login form
// This handles POST requests to /login (when the user submits the form)
app.post('/login', (req, res) => {
 
    // Get the values the user typed into the form
    const username = req.body.username;
    const password = req.body.password;
 
    // Compare them to the username and password stored in .env
    if (username === process.env.ADMIN_USER &&
        password === process.env.ADMIN_PASSWORD) {
 
        // Correct! Remember that this user is logged in
        req.session.loggedIn = true;
 
        // Send them to the admin page
        res.redirect('/admin');
 
    } else {
        // Wrong username or password - show the form again with an error
        // Note: we don't say WHICH one was wrong. That would give an
        // attacker a hint (e.g., "the username is right, keep guessing").
        res.render('login', { error: 'Invalid username or password.' });
    }
});

// Log out - http://localhost:3000/logout
// req.session.destroy() deletes the session from the server.
// When it's finished, we send the user back to the login page.
app.get('/logout', (req, res) => {
    req.session.destroy(() => {
        res.redirect('/login');
    });
});

// Add an admin route
app.get('/admin', requireLogin, async(req, res) => {
    try {
        const [contacts] = await pool.query('SELECT * FROM contacts ORDER BY timestamp DESC');
        res.render('admin', {contacts});
    } catch(err) {
        console.error('Database error: ', err);
        res.status(500).send('Database error occurred.');
    }
});

app.get('/portfolio', (req, res) => {
  res.render('portfolio');
});

/*
 * Start the server and tell it listen on the port
 * specified above. Note the backticks!
 */
app.listen(PORT, () => {
console.log(`Server is running at http://localhost:${PORT}`);
});
