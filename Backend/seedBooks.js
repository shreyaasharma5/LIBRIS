import "dotenv/config";
import mongoose from "mongoose";
import Book from "./models/book.js";
import Library from "./models/library.js";
import User from "./models/user.js";

/*
 * LIBRIS DISCOVERY CATALOG
 * ------------------------
 * 76 diverse public-domain titles with verified Project Gutenberg IDs.
 * The seed is idempotent: it upserts these catalog records instead of
 * deleting the entire library, so librarian-added books are preserved.
 */
const books = [
  {
    "title": "Pride and Prejudice",
    "author": "Jane Austen",
    "isbn": "LIBRIS-1342-9518",
    "category": "Romance",
    "yearOfPublication": 1813,
    "rating": 4.8,
    "isMustRead": true,
    "description": "Pride and Prejudice by Jane Austen, exploring love and society and wit and class and relationships.",
    "summary": "A romance classic centered on love and society and wit and class and relationships.",
    "gutenbergId": "1342",
    "themes": [
      "Love",
      "society",
      "wit",
      "class",
      "relationships"
    ],
    "language": "English",
    "popularityScore": 118.2
  },
  {
    "title": "Sense and Sensibility",
    "author": "Jane Austen",
    "isbn": "LIBRIS-161-9662",
    "category": "Romance",
    "yearOfPublication": 1811,
    "rating": 4.7,
    "isMustRead": true,
    "description": "Sense and Sensibility by Jane Austen, exploring love and family and society and class and marriage.",
    "summary": "A romance classic centered on love and family and society and class and marriage.",
    "gutenbergId": "161",
    "themes": [
      "Love",
      "family",
      "society",
      "class",
      "marriage"
    ],
    "language": "English",
    "popularityScore": 115.1
  },
  {
    "title": "Emma",
    "author": "Jane Austen",
    "isbn": "LIBRIS-158-9587",
    "category": "Romance",
    "yearOfPublication": 1815,
    "rating": 4.7,
    "isMustRead": true,
    "description": "Emma by Jane Austen, exploring love and matchmaking and friendship and class and self-discovery.",
    "summary": "A romance classic centered on love and matchmaking and friendship and class and self-discovery.",
    "gutenbergId": "158",
    "themes": [
      "Love",
      "matchmaking",
      "friendship",
      "class",
      "self-discovery"
    ],
    "language": "English",
    "popularityScore": 114.8
  },
  {
    "title": "Mansfield Park",
    "author": "Jane Austen",
    "isbn": "LIBRIS-141-3541",
    "category": "Romance",
    "yearOfPublication": 1814,
    "rating": 4.5,
    "isMustRead": false,
    "description": "Mansfield Park by Jane Austen, exploring family and morality and society and love and class.",
    "summary": "A romance classic centered on family and morality and society and love and class.",
    "gutenbergId": "141",
    "themes": [
      "Family",
      "morality",
      "society",
      "love",
      "class"
    ],
    "language": "English",
    "popularityScore": 92.1
  },
  {
    "title": "Northanger Abbey",
    "author": "Jane Austen",
    "isbn": "LIBRIS-121-9792",
    "category": "Romance",
    "yearOfPublication": 1817,
    "rating": 4.4,
    "isMustRead": false,
    "description": "Northanger Abbey by Jane Austen, exploring gothic fiction and satire and friendship and romance.",
    "summary": "A romance classic centered on gothic fiction and satire and friendship and romance.",
    "gutenbergId": "121",
    "themes": [
      "Gothic fiction",
      "satire",
      "friendship",
      "romance"
    ],
    "language": "English",
    "popularityScore": 88.1
  },
  {
    "title": "Persuasion",
    "author": "Jane Austen",
    "isbn": "LIBRIS-105-9686",
    "category": "Romance",
    "yearOfPublication": 1818,
    "rating": 4.7,
    "isMustRead": true,
    "description": "Persuasion by Jane Austen, exploring second chances and love and regret and family.",
    "summary": "A romance classic centered on second chances and love and regret and family.",
    "gutenbergId": "105",
    "themes": [
      "Second chances",
      "love",
      "regret",
      "family"
    ],
    "language": "English",
    "popularityScore": 115.5
  },
  {
    "title": "Frankenstein",
    "author": "Mary Shelley",
    "isbn": "LIBRIS-84-2114",
    "category": "Gothic",
    "yearOfPublication": 1818,
    "rating": 4.7,
    "isMustRead": true,
    "description": "Frankenstein by Mary Shelley, exploring creation and science and isolation and ambition and responsibility.",
    "summary": "A gothic classic centered on creation and science and isolation and ambition and responsibility.",
    "gutenbergId": "84",
    "themes": [
      "Creation",
      "science",
      "isolation",
      "ambition",
      "responsibility"
    ],
    "language": "English",
    "popularityScore": 116.4
  },
  {
    "title": "The Last Man",
    "author": "Mary Shelley",
    "isbn": "LIBRIS-18247-7648",
    "category": "Science Fiction",
    "yearOfPublication": 1826,
    "rating": 4.3,
    "isMustRead": false,
    "description": "The Last Man by Mary Shelley, exploring apocalypse and isolation and friendship and humanity.",
    "summary": "A science fiction classic centered on apocalypse and isolation and friendship and humanity.",
    "gutenbergId": "18247",
    "themes": [
      "Apocalypse",
      "isolation",
      "friendship",
      "humanity"
    ],
    "language": "English",
    "popularityScore": 86.7
  },
  {
    "title": "Dracula",
    "author": "Bram Stoker",
    "isbn": "LIBRIS-345-1095",
    "category": "Horror",
    "yearOfPublication": 1897,
    "rating": 4.7,
    "isMustRead": true,
    "description": "Dracula by Bram Stoker, exploring vampires and fear and gothic and survival and obsession.",
    "summary": "A horror classic centered on vampires and fear and gothic and survival and obsession.",
    "gutenbergId": "345",
    "themes": [
      "Vampires",
      "fear",
      "Gothic",
      "survival",
      "obsession"
    ],
    "language": "English",
    "popularityScore": 115.5
  },
  {
    "title": "The Picture of Dorian Gray",
    "author": "Oscar Wilde",
    "isbn": "LIBRIS-174-9570",
    "category": "Gothic",
    "yearOfPublication": 1890,
    "rating": 4.6,
    "isMustRead": true,
    "description": "The Picture of Dorian Gray by Oscar Wilde, exploring beauty and morality and vanity and temptation and identity.",
    "summary": "A gothic classic centered on beauty and morality and vanity and temptation and identity.",
    "gutenbergId": "174",
    "themes": [
      "Beauty",
      "morality",
      "vanity",
      "temptation",
      "identity"
    ],
    "language": "English",
    "popularityScore": 114.4
  },
  {
    "title": "The Importance of Being Earnest",
    "author": "Oscar Wilde",
    "isbn": "LIBRIS-844-6068",
    "category": "Comedy",
    "yearOfPublication": 1895,
    "rating": 4.6,
    "isMustRead": false,
    "description": "The Importance of Being Earnest by Oscar Wilde, exploring satire and identity and marriage and society and wit.",
    "summary": "A comedy classic centered on satire and identity and marriage and society and wit.",
    "gutenbergId": "844",
    "themes": [
      "Satire",
      "identity",
      "marriage",
      "society",
      "wit"
    ],
    "language": "English",
    "popularityScore": 92.4
  },
  {
    "title": "The Canterville Ghost",
    "author": "Oscar Wilde",
    "isbn": "LIBRIS-145-6068",
    "category": "Fantasy",
    "yearOfPublication": 1887,
    "rating": 4.4,
    "isMustRead": false,
    "description": "The Canterville Ghost by Oscar Wilde, exploring ghosts and humor and family and friendship.",
    "summary": "A fantasy classic centered on ghosts and humor and family and friendship.",
    "gutenbergId": "145",
    "themes": [
      "Ghosts",
      "humor",
      "family",
      "friendship"
    ],
    "language": "English",
    "popularityScore": 90.5
  },
  {
    "title": "Jane Eyre",
    "author": "Charlotte Bronte",
    "isbn": "LIBRIS-1260-1146",
    "category": "Romance",
    "yearOfPublication": 1847,
    "rating": 4.8,
    "isMustRead": true,
    "description": "Jane Eyre by Charlotte Bronte, exploring love and independence and identity and morality and class.",
    "summary": "A romance classic centered on love and independence and identity and morality and class.",
    "gutenbergId": "1260",
    "themes": [
      "Love",
      "independence",
      "identity",
      "morality",
      "class"
    ],
    "language": "English",
    "popularityScore": 116.0
  },
  {
    "title": "Wuthering Heights",
    "author": "Emily Bronte",
    "isbn": "LIBRIS-768-9556",
    "category": "Romance",
    "yearOfPublication": 1847,
    "rating": 4.6,
    "isMustRead": true,
    "description": "Wuthering Heights by Emily Bronte, exploring obsession and revenge and love and family and class.",
    "summary": "A romance classic centered on obsession and revenge and love and family and class.",
    "gutenbergId": "768",
    "themes": [
      "Obsession",
      "revenge",
      "love",
      "family",
      "class"
    ],
    "language": "English",
    "popularityScore": 113.8
  },
  {
    "title": "Villette",
    "author": "Charlotte Bronte",
    "isbn": "LIBRIS-9182-4798",
    "category": "Classic",
    "yearOfPublication": 1853,
    "rating": 4.4,
    "isMustRead": false,
    "description": "Villette by Charlotte Bronte, exploring identity and loneliness and education and independence.",
    "summary": "A classic classic centered on identity and loneliness and education and independence.",
    "gutenbergId": "9182",
    "themes": [
      "Identity",
      "loneliness",
      "education",
      "independence"
    ],
    "language": "English",
    "popularityScore": 88.2
  },
  {
    "title": "Little Women",
    "author": "Louisa May Alcott",
    "isbn": "LIBRIS-514-4011",
    "category": "Coming of Age",
    "yearOfPublication": 1868,
    "rating": 4.7,
    "isMustRead": true,
    "description": "Little Women by Louisa May Alcott, exploring family and sisters and ambition and love and growing up.",
    "summary": "A coming of age classic centered on family and sisters and ambition and love and growing up.",
    "gutenbergId": "514",
    "themes": [
      "Family",
      "sisters",
      "ambition",
      "love",
      "growing up"
    ],
    "language": "English",
    "popularityScore": 114.4
  },
  {
    "title": "The Secret Garden",
    "author": "Frances Hodgson Burnett",
    "isbn": "LIBRIS-17396-1066",
    "category": "Children",
    "yearOfPublication": 1911,
    "rating": 4.7,
    "isMustRead": true,
    "description": "The Secret Garden by Frances Hodgson Burnett, exploring friendship and nature and healing and childhood and discovery.",
    "summary": "A children classic centered on friendship and nature and healing and childhood and discovery.",
    "gutenbergId": "17396",
    "themes": [
      "Friendship",
      "nature",
      "healing",
      "childhood",
      "discovery"
    ],
    "language": "English",
    "popularityScore": 116.6
  },
  {
    "title": "A Little Princess",
    "author": "Frances Hodgson Burnett",
    "isbn": "LIBRIS-146-4004",
    "category": "Children",
    "yearOfPublication": 1905,
    "rating": 4.6,
    "isMustRead": false,
    "description": "A Little Princess by Frances Hodgson Burnett, exploring friendship and resilience and imagination and kindness.",
    "summary": "A children classic centered on friendship and resilience and imagination and kindness.",
    "gutenbergId": "146",
    "themes": [
      "Friendship",
      "resilience",
      "imagination",
      "kindness"
    ],
    "language": "English",
    "popularityScore": 94.6
  },
  {
    "title": "Anne of Green Gables",
    "author": "L. M. Montgomery",
    "isbn": "LIBRIS-45-3133",
    "category": "Coming of Age",
    "yearOfPublication": 1908,
    "rating": 4.8,
    "isMustRead": true,
    "description": "Anne of Green Gables by L. M. Montgomery, exploring friendship and imagination and family and childhood and identity.",
    "summary": "A coming of age classic centered on friendship and imagination and family and childhood and identity.",
    "gutenbergId": "45",
    "themes": [
      "Friendship",
      "imagination",
      "family",
      "childhood",
      "identity"
    ],
    "language": "English",
    "popularityScore": 117.5
  },
  {
    "title": "Alice's Adventures in Wonderland",
    "author": "Lewis Carroll",
    "isbn": "LIBRIS-11-2687",
    "category": "Fantasy",
    "yearOfPublication": 1865,
    "rating": 4.7,
    "isMustRead": true,
    "description": "Alice's Adventures in Wonderland by Lewis Carroll, exploring imagination and absurdity and identity and adventure.",
    "summary": "A fantasy classic centered on imagination and absurdity and identity and adventure.",
    "gutenbergId": "11",
    "themes": [
      "Imagination",
      "absurdity",
      "identity",
      "adventure"
    ],
    "language": "English",
    "popularityScore": 115.1
  },
  {
    "title": "Through the Looking-Glass",
    "author": "Lewis Carroll",
    "isbn": "LIBRIS-12-7711",
    "category": "Fantasy",
    "yearOfPublication": 1871,
    "rating": 4.5,
    "isMustRead": false,
    "description": "Through the Looking-Glass by Lewis Carroll, exploring dreams and logic and imagination and identity.",
    "summary": "A fantasy classic centered on dreams and logic and imagination and identity.",
    "gutenbergId": "12",
    "themes": [
      "Dreams",
      "logic",
      "imagination",
      "identity"
    ],
    "language": "English",
    "popularityScore": 91.2
  },
  {
    "title": "The Wonderful Wizard of Oz",
    "author": "L. Frank Baum",
    "isbn": "LIBRIS-55-7058",
    "category": "Fantasy",
    "yearOfPublication": 1900,
    "rating": 4.7,
    "isMustRead": true,
    "description": "The Wonderful Wizard of Oz by L. Frank Baum, exploring adventure and friendship and courage and fantasy.",
    "summary": "A fantasy classic centered on adventure and friendship and courage and fantasy.",
    "gutenbergId": "55",
    "themes": [
      "Adventure",
      "friendship",
      "courage",
      "fantasy"
    ],
    "language": "English",
    "popularityScore": 116.5
  },
  {
    "title": "The Wind in the Willows",
    "author": "Kenneth Grahame",
    "isbn": "LIBRIS-289-9092",
    "category": "Children",
    "yearOfPublication": 1908,
    "rating": 4.6,
    "isMustRead": false,
    "description": "The Wind in the Willows by Kenneth Grahame, exploring friendship and nature and adventure and home.",
    "summary": "A children classic centered on friendship and nature and adventure and home.",
    "gutenbergId": "289",
    "themes": [
      "Friendship",
      "nature",
      "adventure",
      "home"
    ],
    "language": "English",
    "popularityScore": 93.9
  },
  {
    "title": "Peter Pan",
    "author": "J. M. Barrie",
    "isbn": "LIBRIS-16-7991",
    "category": "Fantasy",
    "yearOfPublication": 1911,
    "rating": 4.5,
    "isMustRead": true,
    "description": "Peter Pan by J. M. Barrie, exploring adventure and childhood and imagination and friendship.",
    "summary": "A fantasy classic centered on adventure and childhood and imagination and friendship.",
    "gutenbergId": "16",
    "themes": [
      "Adventure",
      "childhood",
      "imagination",
      "friendship"
    ],
    "language": "English",
    "popularityScore": 111.6
  },
  {
    "title": "The Jungle Book",
    "author": "Rudyard Kipling",
    "isbn": "LIBRIS-236-1624",
    "category": "Adventure",
    "yearOfPublication": 1894,
    "rating": 4.5,
    "isMustRead": true,
    "description": "The Jungle Book by Rudyard Kipling, exploring nature and identity and survival and friendship and adventure.",
    "summary": "A adventure classic centered on nature and identity and survival and friendship and adventure.",
    "gutenbergId": "236",
    "themes": [
      "Nature",
      "identity",
      "survival",
      "friendship",
      "adventure"
    ],
    "language": "English",
    "popularityScore": 112.6
  },
  {
    "title": "Kim",
    "author": "Rudyard Kipling",
    "isbn": "LIBRIS-2226-7283",
    "category": "Adventure",
    "yearOfPublication": 1901,
    "rating": 4.4,
    "isMustRead": false,
    "description": "Kim by Rudyard Kipling, exploring india and espionage and identity and adventure.",
    "summary": "A adventure classic centered on india and espionage and identity and adventure.",
    "gutenbergId": "2226",
    "themes": [
      "India",
      "espionage",
      "identity",
      "adventure"
    ],
    "language": "English",
    "popularityScore": 88.6
  },
  {
    "title": "The Adventures of Sherlock Holmes",
    "author": "Arthur Conan Doyle",
    "isbn": "LIBRIS-1661-0336",
    "category": "Mystery",
    "yearOfPublication": 1892,
    "rating": 4.8,
    "isMustRead": true,
    "description": "The Adventures of Sherlock Holmes by Arthur Conan Doyle, exploring detective and deduction and crime and friendship and mystery.",
    "summary": "A mystery classic centered on detective and deduction and crime and friendship and mystery.",
    "gutenbergId": "1661",
    "themes": [
      "Detective",
      "deduction",
      "crime",
      "friendship",
      "mystery"
    ],
    "language": "English",
    "popularityScore": 117.1
  },
  {
    "title": "The Hound of the Baskervilles",
    "author": "Arthur Conan Doyle",
    "isbn": "LIBRIS-2852-6461",
    "category": "Mystery",
    "yearOfPublication": 1902,
    "rating": 4.8,
    "isMustRead": true,
    "description": "The Hound of the Baskervilles by Arthur Conan Doyle, exploring detective and investigation and gothic and suspense.",
    "summary": "A mystery classic centered on detective and investigation and gothic and suspense.",
    "gutenbergId": "2852",
    "themes": [
      "Detective",
      "investigation",
      "Gothic",
      "suspense"
    ],
    "language": "English",
    "popularityScore": 116.2
  },
  {
    "title": "The Sign of the Four",
    "author": "Arthur Conan Doyle",
    "isbn": "LIBRIS-2097-9077",
    "category": "Mystery",
    "yearOfPublication": 1890,
    "rating": 4.6,
    "isMustRead": false,
    "description": "The Sign of the Four by Arthur Conan Doyle, exploring mystery and treasure and deduction and crime.",
    "summary": "A mystery classic centered on mystery and treasure and deduction and crime.",
    "gutenbergId": "2097",
    "themes": [
      "Mystery",
      "treasure",
      "deduction",
      "crime"
    ],
    "language": "English",
    "popularityScore": 94.7
  },
  {
    "title": "The Lost World",
    "author": "Arthur Conan Doyle",
    "isbn": "LIBRIS-139-7448",
    "category": "Adventure",
    "yearOfPublication": 1912,
    "rating": 4.4,
    "isMustRead": false,
    "description": "The Lost World by Arthur Conan Doyle, exploring dinosaurs and exploration and science and adventure.",
    "summary": "A adventure classic centered on dinosaurs and exploration and science and adventure.",
    "gutenbergId": "139",
    "themes": [
      "Dinosaurs",
      "exploration",
      "science",
      "adventure"
    ],
    "language": "English",
    "popularityScore": 89.9
  },
  {
    "title": "The Time Machine",
    "author": "H. G. Wells",
    "isbn": "LIBRIS-35-8551",
    "category": "Science Fiction",
    "yearOfPublication": 1895,
    "rating": 4.6,
    "isMustRead": true,
    "description": "The Time Machine by H. G. Wells, exploring time travel and future and science and society.",
    "summary": "A science fiction classic centered on time travel and future and science and society.",
    "gutenbergId": "35",
    "themes": [
      "Time travel",
      "future",
      "science",
      "society"
    ],
    "language": "English",
    "popularityScore": 112.5
  },
  {
    "title": "The War of the Worlds",
    "author": "H. G. Wells",
    "isbn": "LIBRIS-36-8551",
    "category": "Science Fiction",
    "yearOfPublication": 1898,
    "rating": 4.6,
    "isMustRead": true,
    "description": "The War of the Worlds by H. G. Wells, exploring aliens and invasion and survival and science and humanity.",
    "summary": "A science fiction classic centered on aliens and invasion and survival and science and humanity.",
    "gutenbergId": "36",
    "themes": [
      "Aliens",
      "invasion",
      "survival",
      "science",
      "humanity"
    ],
    "language": "English",
    "popularityScore": 112.6
  },
  {
    "title": "The Invisible Man",
    "author": "H. G. Wells",
    "isbn": "LIBRIS-5230-7042",
    "category": "Science Fiction",
    "yearOfPublication": 1897,
    "rating": 4.5,
    "isMustRead": true,
    "description": "The Invisible Man by H. G. Wells, exploring science and invisibility and isolation and power and morality.",
    "summary": "A science fiction classic centered on science and invisibility and isolation and power and morality.",
    "gutenbergId": "5230",
    "themes": [
      "Science",
      "invisibility",
      "isolation",
      "power",
      "morality"
    ],
    "language": "English",
    "popularityScore": 111.0
  },
  {
    "title": "The Island of Doctor Moreau",
    "author": "H. G. Wells",
    "isbn": "LIBRIS-159-7424",
    "category": "Science Fiction",
    "yearOfPublication": 1896,
    "rating": 4.4,
    "isMustRead": false,
    "description": "The Island of Doctor Moreau by H. G. Wells, exploring science and ethics and experiments and identity.",
    "summary": "A science fiction classic centered on science and ethics and experiments and identity.",
    "gutenbergId": "159",
    "themes": [
      "Science",
      "ethics",
      "experiments",
      "identity"
    ],
    "language": "English",
    "popularityScore": 88.9
  },
  {
    "title": "The First Men in the Moon",
    "author": "H. G. Wells",
    "isbn": "LIBRIS-1013-7462",
    "category": "Science Fiction",
    "yearOfPublication": 1901,
    "rating": 4.3,
    "isMustRead": false,
    "description": "The First Men in the Moon by H. G. Wells, exploring moon and exploration and invention and science.",
    "summary": "A science fiction classic centered on moon and exploration and invention and science.",
    "gutenbergId": "1013",
    "themes": [
      "Moon",
      "exploration",
      "invention",
      "science"
    ],
    "language": "English",
    "popularityScore": 88.3
  },
  {
    "title": "Twenty Thousand Leagues Under the Seas",
    "author": "Jules Verne",
    "isbn": "LIBRIS-164-9271",
    "category": "Adventure",
    "yearOfPublication": 1870,
    "rating": 4.6,
    "isMustRead": true,
    "description": "Twenty Thousand Leagues Under the Seas by Jules Verne, exploring ocean and exploration and science and adventure.",
    "summary": "A adventure classic centered on ocean and exploration and science and adventure.",
    "gutenbergId": "164",
    "themes": [
      "Ocean",
      "exploration",
      "science",
      "adventure"
    ],
    "language": "English",
    "popularityScore": 113.4
  },
  {
    "title": "Journey to the Centre of the Earth",
    "author": "Jules Verne",
    "isbn": "LIBRIS-18857-5382",
    "category": "Adventure",
    "yearOfPublication": 1864,
    "rating": 4.6,
    "isMustRead": true,
    "description": "Journey to the Centre of the Earth by Jules Verne, exploring exploration and science and underground and adventure.",
    "summary": "A adventure classic centered on exploration and science and underground and adventure.",
    "gutenbergId": "18857",
    "themes": [
      "Exploration",
      "science",
      "underground",
      "adventure"
    ],
    "language": "English",
    "popularityScore": 113.7
  },
  {
    "title": "Around the World in Eighty Days",
    "author": "Jules Verne",
    "isbn": "LIBRIS-103-9065",
    "category": "Adventure",
    "yearOfPublication": 1872,
    "rating": 4.6,
    "isMustRead": true,
    "description": "Around the World in Eighty Days by Jules Verne, exploring travel and adventure and time and friendship.",
    "summary": "A adventure classic centered on travel and adventure and time and friendship.",
    "gutenbergId": "103",
    "themes": [
      "Travel",
      "adventure",
      "time",
      "friendship"
    ],
    "language": "English",
    "popularityScore": 113.3
  },
  {
    "title": "The Mysterious Island",
    "author": "Jules Verne",
    "isbn": "LIBRIS-1268-7841",
    "category": "Adventure",
    "yearOfPublication": 1874,
    "rating": 4.4,
    "isMustRead": false,
    "description": "The Mysterious Island by Jules Verne, exploring survival and invention and exploration and friendship.",
    "summary": "A adventure classic centered on survival and invention and exploration and friendship.",
    "gutenbergId": "1268",
    "themes": [
      "Survival",
      "invention",
      "exploration",
      "friendship"
    ],
    "language": "English",
    "popularityScore": 88.8
  },
  {
    "title": "Moby-Dick",
    "author": "Herman Melville",
    "isbn": "LIBRIS-2701-0786",
    "category": "Adventure",
    "yearOfPublication": 1851,
    "rating": 4.4,
    "isMustRead": false,
    "description": "Moby-Dick by Herman Melville, exploring obsession and sea and nature and fate and adventure.",
    "summary": "A adventure classic centered on obsession and sea and nature and fate and adventure.",
    "gutenbergId": "2701",
    "themes": [
      "Obsession",
      "sea",
      "nature",
      "fate",
      "adventure"
    ],
    "language": "English",
    "popularityScore": 88.1
  },
  {
    "title": "The Scarlet Letter",
    "author": "Nathaniel Hawthorne",
    "isbn": "LIBRIS-25344-7261",
    "category": "Classic",
    "yearOfPublication": 1850,
    "rating": 4.3,
    "isMustRead": false,
    "description": "The Scarlet Letter by Nathaniel Hawthorne, exploring guilt and society and identity and morality.",
    "summary": "A classic classic centered on guilt and society and identity and morality.",
    "gutenbergId": "25344",
    "themes": [
      "Guilt",
      "society",
      "identity",
      "morality"
    ],
    "language": "English",
    "popularityScore": 88.4
  },
  {
    "title": "The House of the Seven Gables",
    "author": "Nathaniel Hawthorne",
    "isbn": "LIBRIS-512-4682",
    "category": "Gothic",
    "yearOfPublication": 1851,
    "rating": 4.2,
    "isMustRead": false,
    "description": "The House of the Seven Gables by Nathaniel Hawthorne, exploring family and guilt and inheritance and mystery.",
    "summary": "A gothic classic centered on family and guilt and inheritance and mystery.",
    "gutenbergId": "512",
    "themes": [
      "Family",
      "guilt",
      "inheritance",
      "mystery"
    ],
    "language": "English",
    "popularityScore": 84.2
  },
  {
    "title": "The Adventures of Tom Sawyer",
    "author": "Mark Twain",
    "isbn": "LIBRIS-74-9563",
    "category": "Coming of Age",
    "yearOfPublication": 1876,
    "rating": 4.6,
    "isMustRead": true,
    "description": "The Adventures of Tom Sawyer by Mark Twain, exploring childhood and friendship and adventure and freedom.",
    "summary": "A coming of age classic centered on childhood and friendship and adventure and freedom.",
    "gutenbergId": "74",
    "themes": [
      "Childhood",
      "friendship",
      "adventure",
      "freedom"
    ],
    "language": "English",
    "popularityScore": 113.4
  },
  {
    "title": "Adventures of Huckleberry Finn",
    "author": "Mark Twain",
    "isbn": "LIBRIS-76-7179",
    "category": "Adventure",
    "yearOfPublication": 1884,
    "rating": 4.6,
    "isMustRead": true,
    "description": "Adventures of Huckleberry Finn by Mark Twain, exploring friendship and freedom and morality and journey.",
    "summary": "A adventure classic centered on friendship and freedom and morality and journey.",
    "gutenbergId": "76",
    "themes": [
      "Friendship",
      "freedom",
      "morality",
      "journey"
    ],
    "language": "English",
    "popularityScore": 113.6
  },
  {
    "title": "A Connecticut Yankee in King Arthur's Court",
    "author": "Mark Twain",
    "isbn": "LIBRIS-86-7489",
    "category": "Fantasy",
    "yearOfPublication": 1889,
    "rating": 4.3,
    "isMustRead": false,
    "description": "A Connecticut Yankee in King Arthur's Court by Mark Twain, exploring time travel and satire and technology and history.",
    "summary": "A fantasy classic centered on time travel and satire and technology and history.",
    "gutenbergId": "86",
    "themes": [
      "Time travel",
      "satire",
      "technology",
      "history"
    ],
    "language": "English",
    "popularityScore": 88.6
  },
  {
    "title": "The Prince and the Pauper",
    "author": "Mark Twain",
    "isbn": "LIBRIS-1837-6690",
    "category": "Historical",
    "yearOfPublication": 1881,
    "rating": 4.3,
    "isMustRead": false,
    "description": "The Prince and the Pauper by Mark Twain, exploring identity and class and royalty and friendship.",
    "summary": "A historical classic centered on identity and class and royalty and friendship.",
    "gutenbergId": "1837",
    "themes": [
      "Identity",
      "class",
      "royalty",
      "friendship"
    ],
    "language": "English",
    "popularityScore": 86.7
  },
  {
    "title": "The Call of the Wild",
    "author": "Jack London",
    "isbn": "LIBRIS-215-1059",
    "category": "Adventure",
    "yearOfPublication": 1903,
    "rating": 4.7,
    "isMustRead": true,
    "description": "The Call of the Wild by Jack London, exploring nature and survival and animals and freedom.",
    "summary": "A adventure classic centered on nature and survival and animals and freedom.",
    "gutenbergId": "215",
    "themes": [
      "Nature",
      "survival",
      "animals",
      "freedom"
    ],
    "language": "English",
    "popularityScore": 114.5
  },
  {
    "title": "White Fang",
    "author": "Jack London",
    "isbn": "LIBRIS-910-1011",
    "category": "Adventure",
    "yearOfPublication": 1906,
    "rating": 4.6,
    "isMustRead": true,
    "description": "White Fang by Jack London, exploring nature and survival and animals and civilization.",
    "summary": "A adventure classic centered on nature and survival and animals and civilization.",
    "gutenbergId": "910",
    "themes": [
      "Nature",
      "survival",
      "animals",
      "civilization"
    ],
    "language": "English",
    "popularityScore": 113.0
  },
  {
    "title": "The Sea-Wolf",
    "author": "Jack London",
    "isbn": "LIBRIS-1074-7882",
    "category": "Adventure",
    "yearOfPublication": 1904,
    "rating": 4.3,
    "isMustRead": false,
    "description": "The Sea-Wolf by Jack London, exploring sea and survival and power and philosophy.",
    "summary": "A adventure classic centered on sea and survival and power and philosophy.",
    "gutenbergId": "1074",
    "themes": [
      "Sea",
      "survival",
      "power",
      "philosophy"
    ],
    "language": "English",
    "popularityScore": 88.4
  },
  {
    "title": "The Count of Monte Cristo",
    "author": "Alexandre Dumas",
    "isbn": "LIBRIS-1184-9266",
    "category": "Adventure",
    "yearOfPublication": 1844,
    "rating": 4.8,
    "isMustRead": true,
    "description": "The Count of Monte Cristo by Alexandre Dumas, exploring revenge and justice and betrayal and transformation.",
    "summary": "A adventure classic centered on revenge and justice and betrayal and transformation.",
    "gutenbergId": "1184",
    "themes": [
      "Revenge",
      "justice",
      "betrayal",
      "transformation"
    ],
    "language": "English",
    "popularityScore": 117.4
  },
  {
    "title": "The Three Musketeers",
    "author": "Alexandre Dumas",
    "isbn": "LIBRIS-1257-0258",
    "category": "Adventure",
    "yearOfPublication": 1844,
    "rating": 4.7,
    "isMustRead": true,
    "description": "The Three Musketeers by Alexandre Dumas, exploring friendship and loyalty and adventure and honor.",
    "summary": "A adventure classic centered on friendship and loyalty and adventure and honor.",
    "gutenbergId": "1257",
    "themes": [
      "Friendship",
      "loyalty",
      "adventure",
      "honor"
    ],
    "language": "English",
    "popularityScore": 116.7
  },
  {
    "title": "The Man in the Iron Mask",
    "author": "Alexandre Dumas",
    "isbn": "LIBRIS-2759-7926",
    "category": "Historical",
    "yearOfPublication": 1847,
    "rating": 4.4,
    "isMustRead": false,
    "description": "The Man in the Iron Mask by Alexandre Dumas, exploring royalty and identity and imprisonment and intrigue.",
    "summary": "A historical classic centered on royalty and identity and imprisonment and intrigue.",
    "gutenbergId": "2759",
    "themes": [
      "Royalty",
      "identity",
      "imprisonment",
      "intrigue"
    ],
    "language": "English",
    "popularityScore": 90.9
  },
  {
    "title": "Les Misérables",
    "author": "Victor Hugo",
    "isbn": "LIBRIS-135-9439",
    "category": "Historical",
    "yearOfPublication": 1862,
    "rating": 4.7,
    "isMustRead": true,
    "description": "Les Misérables by Victor Hugo, exploring justice and redemption and poverty and revolution.",
    "summary": "A historical classic centered on justice and redemption and poverty and revolution.",
    "gutenbergId": "135",
    "themes": [
      "Justice",
      "redemption",
      "poverty",
      "revolution"
    ],
    "language": "English",
    "popularityScore": 115.5
  },
  {
    "title": "The Hunchback of Notre-Dame",
    "author": "Victor Hugo",
    "isbn": "LIBRIS-2610-3530",
    "category": "Gothic",
    "yearOfPublication": 1831,
    "rating": 4.5,
    "isMustRead": true,
    "description": "The Hunchback of Notre-Dame by Victor Hugo, exploring love and society and architecture and tragedy.",
    "summary": "A gothic classic centered on love and society and architecture and tragedy.",
    "gutenbergId": "2610",
    "themes": [
      "Love",
      "society",
      "architecture",
      "tragedy"
    ],
    "language": "English",
    "popularityScore": 110.0
  },
  {
    "title": "The Three Kingdoms",
    "author": "Luo Guanzhong",
    "isbn": "LIBRIS-23950-6606",
    "category": "Historical",
    "yearOfPublication": 1522,
    "rating": 4.2,
    "isMustRead": false,
    "description": "The Three Kingdoms by Luo Guanzhong, exploring war and strategy and loyalty and politics and china.",
    "summary": "A historical classic centered on war and strategy and loyalty and politics and china.",
    "gutenbergId": "23950",
    "themes": [
      "War",
      "strategy",
      "loyalty",
      "politics",
      "China"
    ],
    "language": "English",
    "popularityScore": 85.0
  },
  {
    "title": "The Odyssey",
    "author": "Homer",
    "isbn": "LIBRIS-1727-9952",
    "category": "Mythology",
    "yearOfPublication": -700,
    "rating": 4.7,
    "isMustRead": true,
    "description": "The Odyssey by Homer, exploring mythology and journey and homecoming and adventure.",
    "summary": "A mythology classic centered on mythology and journey and homecoming and adventure.",
    "gutenbergId": "1727",
    "themes": [
      "Mythology",
      "journey",
      "homecoming",
      "adventure"
    ],
    "language": "English",
    "popularityScore": 115.7
  },
  {
    "title": "The Iliad",
    "author": "Homer",
    "isbn": "LIBRIS-6130-5360",
    "category": "Mythology",
    "yearOfPublication": -700,
    "rating": 4.6,
    "isMustRead": true,
    "description": "The Iliad by Homer, exploring war and honor and gods and fate and heroism.",
    "summary": "A mythology classic centered on war and honor and gods and fate and heroism.",
    "gutenbergId": "6130",
    "themes": [
      "War",
      "honor",
      "gods",
      "fate",
      "heroism"
    ],
    "language": "English",
    "popularityScore": 113.0
  },
  {
    "title": "The Divine Comedy",
    "author": "Dante Alighieri",
    "isbn": "LIBRIS-8800-7223",
    "category": "Poetry",
    "yearOfPublication": 1320,
    "rating": 4.5,
    "isMustRead": false,
    "description": "The Divine Comedy by Dante Alighieri, exploring afterlife and morality and journey and spirituality.",
    "summary": "A poetry classic centered on afterlife and morality and journey and spirituality.",
    "gutenbergId": "8800",
    "themes": [
      "Afterlife",
      "morality",
      "journey",
      "spirituality"
    ],
    "language": "English",
    "popularityScore": 91.0
  },
  {
    "title": "Don Quixote",
    "author": "Miguel de Cervantes",
    "isbn": "LIBRIS-996-4347",
    "category": "Classic",
    "yearOfPublication": 1605,
    "rating": 4.6,
    "isMustRead": true,
    "description": "Don Quixote by Miguel de Cervantes, exploring adventure and imagination and satire and idealism.",
    "summary": "A classic classic centered on adventure and imagination and satire and idealism.",
    "gutenbergId": "996",
    "themes": [
      "Adventure",
      "imagination",
      "satire",
      "idealism"
    ],
    "language": "English",
    "popularityScore": 112.6
  },
  {
    "title": "The Metamorphosis",
    "author": "Franz Kafka",
    "isbn": "LIBRIS-5200-3690",
    "category": "Literary Fiction",
    "yearOfPublication": 1915,
    "rating": 4.5,
    "isMustRead": true,
    "description": "The Metamorphosis by Franz Kafka, exploring alienation and identity and family and absurdity.",
    "summary": "A literary fiction classic centered on alienation and identity and family and absurdity.",
    "gutenbergId": "5200",
    "themes": [
      "Alienation",
      "identity",
      "family",
      "absurdity"
    ],
    "language": "English",
    "popularityScore": 111.0
  },
  {
    "title": "The Trial",
    "author": "Franz Kafka",
    "isbn": "LIBRIS-7849-9990",
    "category": "Literary Fiction",
    "yearOfPublication": 1925,
    "rating": 4.4,
    "isMustRead": false,
    "description": "The Trial by Franz Kafka, exploring bureaucracy and justice and anxiety and absurdity.",
    "summary": "A literary fiction classic centered on bureaucracy and justice and anxiety and absurdity.",
    "gutenbergId": "7849",
    "themes": [
      "Bureaucracy",
      "justice",
      "anxiety",
      "absurdity"
    ],
    "language": "English",
    "popularityScore": 89.9
  },
  {
    "title": "The Republic",
    "author": "Plato",
    "isbn": "LIBRIS-1497-5113",
    "category": "Philosophy",
    "yearOfPublication": -380,
    "rating": 4.5,
    "isMustRead": true,
    "description": "The Republic by Plato, exploring justice and politics and education and philosophy.",
    "summary": "A philosophy classic centered on justice and politics and education and philosophy.",
    "gutenbergId": "1497",
    "themes": [
      "Justice",
      "politics",
      "education",
      "philosophy"
    ],
    "language": "English",
    "popularityScore": 112.7
  },
  {
    "title": "Meditations",
    "author": "Marcus Aurelius",
    "isbn": "LIBRIS-2680-5862",
    "category": "Philosophy",
    "yearOfPublication": 180,
    "rating": 4.7,
    "isMustRead": true,
    "description": "Meditations by Marcus Aurelius, exploring stoicism and discipline and resilience and wisdom.",
    "summary": "A philosophy classic centered on stoicism and discipline and resilience and wisdom.",
    "gutenbergId": "2680",
    "themes": [
      "Stoicism",
      "discipline",
      "resilience",
      "wisdom"
    ],
    "language": "English",
    "popularityScore": 115.0
  },
  {
    "title": "Thus Spoke Zarathustra",
    "author": "Friedrich Nietzsche",
    "isbn": "LIBRIS-1998-1185",
    "category": "Philosophy",
    "yearOfPublication": 1883,
    "rating": 4.3,
    "isMustRead": false,
    "description": "Thus Spoke Zarathustra by Friedrich Nietzsche, exploring philosophy and morality and individualism and meaning.",
    "summary": "A philosophy classic centered on philosophy and morality and individualism and meaning.",
    "gutenbergId": "1998",
    "themes": [
      "Philosophy",
      "morality",
      "individualism",
      "meaning"
    ],
    "language": "English",
    "popularityScore": 87.8
  },
  {
    "title": "The Art of War",
    "author": "Sun Tzu",
    "isbn": "LIBRIS-17405-2255",
    "category": "Strategy",
    "yearOfPublication": -500,
    "rating": 4.6,
    "isMustRead": true,
    "description": "The Art of War by Sun Tzu, exploring strategy and leadership and conflict and planning.",
    "summary": "A strategy classic centered on strategy and leadership and conflict and planning.",
    "gutenbergId": "17405",
    "themes": [
      "Strategy",
      "leadership",
      "conflict",
      "planning"
    ],
    "language": "English",
    "popularityScore": 112.5
  },
  {
    "title": "Aesop's Fables",
    "author": "Aesop",
    "isbn": "LIBRIS-11339-7174",
    "category": "Classics",
    "yearOfPublication": -600,
    "rating": 4.4,
    "isMustRead": false,
    "description": "Aesop's Fables by Aesop, exploring morality and animals and wisdom and storytelling.",
    "summary": "A classics classic centered on morality and animals and wisdom and storytelling.",
    "gutenbergId": "11339",
    "themes": [
      "Morality",
      "animals",
      "wisdom",
      "storytelling"
    ],
    "language": "English",
    "popularityScore": 90.9
  },
  {
    "title": "The Wonderful Adventures of Nils",
    "author": "Selma Lagerlöf",
    "isbn": "LIBRIS-26740-3226",
    "category": "Fantasy",
    "yearOfPublication": 1906,
    "rating": 4.3,
    "isMustRead": false,
    "description": "The Wonderful Adventures of Nils by Selma Lagerlöf, exploring travel and nature and animals and transformation.",
    "summary": "A fantasy classic centered on travel and nature and animals and transformation.",
    "gutenbergId": "26740",
    "themes": [
      "Travel",
      "nature",
      "animals",
      "transformation"
    ],
    "language": "English",
    "popularityScore": 87.0
  },
  {
    "title": "The Importance of Being Earnest",
    "author": "Oscar Wilde",
    "isbn": "LIBRIS-844-6068",
    "category": "Comedy",
    "yearOfPublication": 1895,
    "rating": 4.6,
    "isMustRead": false,
    "description": "The Importance of Being Earnest by Oscar Wilde, exploring satire and identity and marriage and society and wit.",
    "summary": "A comedy classic centered on satire and identity and marriage and society and wit.",
    "gutenbergId": "844",
    "themes": [
      "Satire",
      "identity",
      "marriage",
      "society",
      "wit"
    ],
    "language": "English",
    "popularityScore": 92.4
  },
  {
    "title": "The Yellow Wallpaper",
    "author": "Charlotte Perkins Gilman",
    "isbn": "LIBRIS-1952-7300",
    "category": "Horror",
    "yearOfPublication": 1892,
    "rating": 4.5,
    "isMustRead": false,
    "description": "The Yellow Wallpaper by Charlotte Perkins Gilman, exploring mental confinement and identity and gender and isolation.",
    "summary": "A horror classic centered on mental confinement and identity and gender and isolation.",
    "gutenbergId": "1952",
    "themes": [
      "Mental confinement",
      "identity",
      "gender",
      "isolation"
    ],
    "language": "English",
    "popularityScore": 90.2
  },
  {
    "title": "The Turn of the Screw",
    "author": "Henry James",
    "isbn": "LIBRIS-209-2374",
    "category": "Horror",
    "yearOfPublication": 1898,
    "rating": 4.4,
    "isMustRead": false,
    "description": "The Turn of the Screw by Henry James, exploring ghosts and suspense and ambiguity and fear.",
    "summary": "A horror classic centered on ghosts and suspense and ambiguity and fear.",
    "gutenbergId": "209",
    "themes": [
      "Ghosts",
      "suspense",
      "ambiguity",
      "fear"
    ],
    "language": "English",
    "popularityScore": 90.9
  },
  {
    "title": "The Phantom of the Opera",
    "author": "Gaston Leroux",
    "isbn": "LIBRIS-175-5660",
    "category": "Mystery",
    "yearOfPublication": 1910,
    "rating": 4.4,
    "isMustRead": false,
    "description": "The Phantom of the Opera by Gaston Leroux, exploring mystery and obsession and theatre and tragedy.",
    "summary": "A mystery classic centered on mystery and obsession and theatre and tragedy.",
    "gutenbergId": "175",
    "themes": [
      "Mystery",
      "obsession",
      "theatre",
      "tragedy"
    ],
    "language": "English",
    "popularityScore": 90.5
  },
  {
    "title": "A Tale of Two Cities",
    "author": "Charles Dickens",
    "isbn": "LIBRIS-98-9600",
    "category": "Historical",
    "yearOfPublication": 1859,
    "rating": 4.7,
    "isMustRead": true,
    "description": "A Tale of Two Cities by Charles Dickens, exploring revolution and sacrifice and love and justice.",
    "summary": "A historical classic centered on revolution and sacrifice and love and justice.",
    "gutenbergId": "98",
    "themes": [
      "Revolution",
      "sacrifice",
      "love",
      "justice"
    ],
    "language": "English",
    "popularityScore": 114.8
  },
  {
    "title": "Great Expectations",
    "author": "Charles Dickens",
    "isbn": "LIBRIS-1400-9563",
    "category": "Coming of Age",
    "yearOfPublication": 1861,
    "rating": 4.6,
    "isMustRead": true,
    "description": "Great Expectations by Charles Dickens, exploring ambition and class and identity and love.",
    "summary": "A coming of age classic centered on ambition and class and identity and love.",
    "gutenbergId": "1400",
    "themes": [
      "Ambition",
      "class",
      "identity",
      "love"
    ],
    "language": "English",
    "popularityScore": 114.0
  },
  {
    "title": "Oliver Twist",
    "author": "Charles Dickens",
    "isbn": "LIBRIS-730-0221",
    "category": "Classic",
    "yearOfPublication": 1838,
    "rating": 4.5,
    "isMustRead": true,
    "description": "Oliver Twist by Charles Dickens, exploring poverty and childhood and crime and society.",
    "summary": "A classic classic centered on poverty and childhood and crime and society.",
    "gutenbergId": "730",
    "themes": [
      "Poverty",
      "childhood",
      "crime",
      "society"
    ],
    "language": "English",
    "popularityScore": 111.0
  },
  {
    "title": "David Copperfield",
    "author": "Charles Dickens",
    "isbn": "LIBRIS-766-9442",
    "category": "Coming of Age",
    "yearOfPublication": 1850,
    "rating": 4.5,
    "isMustRead": false,
    "description": "David Copperfield by Charles Dickens, exploring growing up and resilience and family and identity.",
    "summary": "A coming of age classic centered on growing up and resilience and family and identity.",
    "gutenbergId": "766",
    "themes": [
      "Growing up",
      "resilience",
      "family",
      "identity"
    ],
    "language": "English",
    "popularityScore": 91.6
  },
  {
    "title": "The Christmas Carol",
    "author": "Charles Dickens",
    "isbn": "LIBRIS-46-1983",
    "category": "Fantasy",
    "yearOfPublication": 1843,
    "rating": 4.7,
    "isMustRead": true,
    "description": "The Christmas Carol by Charles Dickens, exploring redemption and kindness and family and transformation.",
    "summary": "A fantasy classic centered on redemption and kindness and family and transformation.",
    "gutenbergId": "46",
    "themes": [
      "Redemption",
      "kindness",
      "family",
      "transformation"
    ],
    "language": "English",
    "popularityScore": 115.6
  }
];

/* =========================================================
   PROJECT GUTENBERG URLS
   ========================================================= */

const getGutenbergReadUrl = (id) => `https://www.gutenberg.org/ebooks/${id}`;
const getGutenbergCoverUrl = (id) =>
  `https://www.gutenberg.org/cache/epub/${id}/pg${id}.cover.medium.jpg`;

/* =========================================================
   SEED
   ========================================================= */

const run = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB connected.");

    const library = await Library.findOne().sort({ createdAt: 1 });
    if (!library) throw new Error("No library exists. Create a library from the Admin Dashboard first.");

    const librarian =
      (await User.findOne({ role: "librarian", assignedLibrary: library._id })) ||
      (await User.findOne({ role: "admin" }));

    if (!librarian) throw new Error("No librarian/admin user exists to assign as addedBy.");

    let created = 0;
    let updated = 0;

    for (const data of books) {
      const bookData = {
        title: data.title,
        author: data.author,
        isbn: data.isbn,
        category: data.category,
        yearOfPublication: data.yearOfPublication,
        rating: data.rating,
        isMustRead: data.isMustRead,
        description: data.description,
        summary: data.summary,
        themes: data.themes,
        language: data.language,
        popularityScore: data.popularityScore,
        coverImageUrl: getGutenbergCoverUrl(data.gutenbergId),
        readUrl: getGutenbergReadUrl(data.gutenbergId),
        infoUrl: getGutenbergReadUrl(data.gutenbergId),
        source: "gutenberg",
        sourceId: String(data.gutenbergId),
        library: library._id,
        addedBy: librarian._id,
        quantity: 5,
        availability: "available",
      };

      const existing = await Book.findOne({ isbn: data.isbn });
      if (existing) {
        await Book.findByIdAndUpdate(existing._id, bookData, {
          new: true,
          runValidators: true,
        });
        updated++;
      } else {
        await Book.create(bookData);
        created++;
      }
    }

    console.log("\n========================================");
    console.log("      LIBRIS DISCOVERY CATALOG READY");
    console.log("========================================");
    console.log(`Seed records: ${books.length}`);
    console.log(`Created: ${created}`);
    console.log(`Updated: ${updated}`);
    console.log(`Library: ${library.name}`);
    console.log("Provider: Project Gutenberg");
    console.log("Existing librarian-added books were preserved.");
    console.log("========================================\n");

    await mongoose.disconnect();
  } catch (error) {
    console.error("BOOK SEED FAILED:", error.message);
    await mongoose.disconnect().catch(() => {});
    process.exit(1);
  }
};

run();
