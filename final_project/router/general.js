const express = require('express');
const axios = require('axios');
let books = require("./booksdb.js");
let isValid = require("./auth_users.js").isValid;
let users = require("./auth_users.js").users;
const public_users = express.Router();

const BASE_URL = process.env.BASE_URL || `http://localhost:${process.env.PORT || 5000}`;

// Helper to wrap synchronous book lookup in a Promise
const findBooksByField = (field, value) => {
  return new Promise((resolve, reject) => {
    const query = value.toLowerCase();
    const matches = Object.keys(books)
      .filter((isbn) => books[isbn][field].toLowerCase() === query)
      .map((isbn) => ({
        isbn,
        author: books[isbn].author,
        title: books[isbn].title,
        reviews: books[isbn].reviews,
      }));
    if (matches.length > 0) {
      resolve(matches);
    } else {
      reject(new Error(`No books found matching ${field}: ${value}`));
    }
  });
};

// Register a new user
public_users.post("/register", (req, res) => {
  const username = req.body.username;
  const password = req.body.password;

  if (!username || !password) {
    return res.status(400).json({ message: "Unable to register user. Username and password are required." });
  }

  if (isValid(username)) {
    users.push({ username, password });
    return res.status(200).json({ message: "User successfully registered. Now you can login" });
  } else {
    return res.status(409).json({ message: "User already exists!" });
  }
});

// Get the book list available in the shop
public_users.get('/', async function (req, res) {
  try {
    const allBooks = await Promise.resolve(books);
    return res.status(200).type('application/json').send(JSON.stringify(allBooks, null, 4));
  } catch (err) {
    return res.status(500).json({ message: "Error retrieving books" });
  }
});

// Get book details based on ISBN
public_users.get('/isbn/:isbn', function (req, res) {
  const isbn = req.params.isbn;
  new Promise((resolve, reject) => {
    if (books[isbn]) {
      resolve(books[isbn]);
    } else {
      reject(new Error(`Book with ISBN ${isbn} not found`));
    }
  })
    .then((book) => res.status(200).type('application/json').send(JSON.stringify(book, null, 4)))
    .catch((err) => res.status(404).json({ message: err.message }));
});

// Get book details based on author
public_users.get('/author/:author', async function (req, res) {
  try {
    const booksbyauthor = await findBooksByField('author', req.params.author);
    return res.status(200).type('application/json').send(JSON.stringify({ booksbyauthor }, null, 4));
  } catch (err) {
    return res.status(404).json({ message: err.message });
  }
});

// Get all books based on title
public_users.get('/title/:title', async function (req, res) {
  try {
    const booksbytitle = await findBooksByField('title', req.params.title);
    return res.status(200).type('application/json').send(JSON.stringify({ booksbytitle }, null, 4));
  } catch (err) {
    return res.status(404).json({ message: err.message });
  }
});

// Get book review
public_users.get('/review/:isbn', function (req, res) {
  const isbn = req.params.isbn;
  if (books[isbn]) {
    return res.status(200).type('application/json').send(JSON.stringify(books[isbn].reviews, null, 4));
  }
  return res.status(404).json({ message: `Book with ISBN ${isbn} not found` });
});

// Task 10: Get the list of books available in the shop using async/await with Axios
async function getAllBooks(baseUrl = BASE_URL) {
  const response = await axios.get(`${baseUrl}/`);
  return response.data;
}

// Task 11: Get book details based on ISBN using Promise callbacks with Axios
function getBookByISBN(isbn, baseUrl = BASE_URL) {
  return axios
    .get(`${baseUrl}/isbn/${encodeURIComponent(isbn)}`)
    .then((response) => response.data);
}

// Task 12: Get book details based on Author using async/await with Axios
async function getBooksByAuthor(author, baseUrl = BASE_URL) {
  const response = await axios.get(`${baseUrl}/author/${encodeURIComponent(author)}`);
  return response.data;
}

// Task 13: Get book details based on Title using Promise callbacks / async-await with Axios
async function getBooksByTitle(title, baseUrl = BASE_URL) {
  const response = await axios.get(`${baseUrl}/title/${encodeURIComponent(title)}`);
  return response.data;
}

module.exports.general = public_users;
module.exports.getAllBooks = getAllBooks;
module.exports.getBookByISBN = getBookByISBN;
module.exports.getBooksByAuthor = getBooksByAuthor;
module.exports.getBooksByTitle = getBooksByTitle;
