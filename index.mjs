import { ApolloServer } from "@apollo/server";
import { startServerAndCreateLambdaHandler, handlers } from "@as-integrations/aws-lambda";

// ─── In-memory Data Store ────────────────────────────────────────────────────

const authors = [
  { id: "a1", name: "George Orwell",       bio: "English novelist, essayist and critic." },
  { id: "a2", name: "Frank Herbert",        bio: "American science fiction author." },
  { id: "a3", name: "J.R.R. Tolkien",       bio: "English author and philologist." },
  { id: "a4", name: "Douglas Adams",        bio: "English author and humorist." },
];

const books = [
  { id: "b1", title: "1984",                      year: 1949, genre: "Dystopian",       authorId: "a1" },
  { id: "b2", title: "Animal Farm",               year: 1945, genre: "Political Satire", authorId: "a1" },
  { id: "b3", title: "Dune",                      year: 1965, genre: "Sci-Fi",           authorId: "a2" },
  { id: "b4", title: "The Lord of the Rings",     year: 1954, genre: "Fantasy",          authorId: "a3" },
  { id: "b5", title: "The Hitchhiker's Guide",    year: 1979, genre: "Sci-Fi Comedy",    authorId: "a4" },
];

// ─── Schema ───────────────────────────────────────────────────────────────────

const typeDefs = `#graphql
  type Author {
    id: ID!
    name: String!
    bio: String
    books: [Book!]!
  }

  type Book {
    id: ID!
    title: String!
    year: Int!
    genre: String!
    author: Author!
  }

  type Query {
    books(genre: String): [Book!]!
    book(id: ID!): Book
    authors: [Author!]!
    author(id: ID!): Author
  }

  type Mutation {
    addBook(title: String!, year: Int!, genre: String!, authorId: ID!): Book!
    addAuthor(name: String!, bio: String): Author!
  }
`;

// ─── Resolvers ────────────────────────────────────────────────────────────────

const resolvers = {
  Query: {
    books: (_, { genre }) => {
      if (genre) return books.filter(b => b.genre.toLowerCase().includes(genre.toLowerCase()));
      return books;
    },
    book: (_, { id }) => books.find(b => b.id === id) ?? null,
    authors: () => authors,
    author: (_, { id }) => authors.find(a => a.id === id) ?? null,
  },

  Mutation: {
    addBook: (_, { title, year, genre, authorId }) => {
      const author = authors.find(a => a.id === authorId);
      if (!author) throw new Error(`Author with id "${authorId}" not found`);

      const newBook = {
        id: `b${books.length + 1}`,
        title,
        year,
        genre,
        authorId,
      };
      books.push(newBook);
      return newBook;
    },

    addAuthor: (_, { name, bio }) => {
      const newAuthor = {
        id: `a${authors.length + 1}`,
        name,
        bio: bio ?? "",
      };
      authors.push(newAuthor);
      return newAuthor;
    },
  },

  // Nested resolvers
  Book: {
    author: (book) => authors.find(a => a.id === book.authorId),
  },
  Author: {
    books: (author) => books.filter(b => b.authorId === author.id),
  },
};

// ─── Apollo Server Setup ─────────────────────────────────────────────────────

const server = new ApolloServer({
  typeDefs,
  resolvers,
  introspection: true,   // keeps GraphQL Playground / Explorer accessible
});

export const handler = startServerAndCreateLambdaHandler(
  server,
  handlers.createAPIGatewayProxyEventV2RequestHandler()
);
