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

// Define the port number where our server will listen
const PORT = 3002;

app.use(express.static('public'));

// Add "middleware" to allow the app to parse form data
// Access form data through req.body
app.use(express.urlencoded({extended: true}));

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
  res.render('contact');
});

app.post('/submit', async(req, res) => {

    // Create a JSON object to store submission data
    const submit = req.body;
    // Add timestamp
    submit['timestamp'] = new Date();
    //If mailing list is not checked, set value to "No"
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

    // Execute the query
    const [result] = await pool.execute(sql, params);

    // Get the id from the newly inserted row
    submit.id = result.insertId;

    // Display confirmation page
    res.render('confirm', {submit});
});

// Add an admin route
app.get('/admin', async(req, res) => {
    try {
        const [contacts] = await pool.query('SELECT * FROM contacts ORDER BY timestamp DESC');
        res.render('admin', {contacts});
    } catch(err) {
        console.error('Database error: ', err);
        res.status(500).sendStatus('Database error occurred.');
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
