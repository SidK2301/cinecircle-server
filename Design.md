# Design

CineCircle uses a local MongoDB database for users, follows, reviews, watchlists, and recommendation lists. TMDB provides remote movie search and details. The Express service stores thin movie records for local references.

```mermaid
classDiagram
direction LR
class User {
  +String _id
  +String username
  +String password
  +String firstName
  +String lastName
  +String email
  +String phone
  +String role
  +String status
  +Date createdAt
}
class Member {
  +String[] favoriteGenres
}
class Curator {
  +String specialty
  +String bio
}
class Admin {
  +String[] permissions
}
class Movie {
  +String _id
  +String title
  +String posterPath
  +String releaseDate
  +String[] genres
  +Date createdAt
  +Date updatedAt
}
class Review {
  +String user
  +String movie
  +Number rating
  +String text
  +Date createdAt
  +Date updatedAt
}
class RecommendationList {
  +String curator
  +String title
  +String description
  +Array items
}
class WatchlistItem {
  +String user
  +String movie
  +Date createdAt
}
class Follow {
  +String follower
  +String following
}
User <|-- Member
User <|-- Curator
User <|-- Admin
User "1" --> "0..*" Review : authors
Movie "1" --> "0..*" Review : receives
User "1" --> "0..*" RecommendationList : owns
RecommendationList "0..*" --> "0..*" Movie : contains
User "1" --> "0..*" WatchlistItem : saves
Movie "1" --> "0..*" WatchlistItem : saved through
User "1" --> "0..*" Follow : follower
User "1" --> "0..*" Follow : following
```

## Implementation notes

- The diagram reflects the implemented Mongoose models: `User` with Member, Curator, and Admin discriminators; `Movie`; `Review`; `RecommendationList`; `WatchlistItem`; and `Follow`.
- Passwords are stored as bcrypt hashes in the `password` field, which is excluded from normal queries. User and association IDs are strings; movie IDs are TMDB IDs stored as strings.
- `Review.user` and `Review.movie` reference their author and movie. A user can write one review per movie. `WatchlistItem` uniquely associates a user with a movie.
- Recommendation lists belong to a Curator. Their ordered items embed the movie ID, optional note, and order value.
- `Follow` represents user-to-user follows; `WatchlistItem` represents the user-to-movie relationship; list items represent the recommendation-list-to-movie relationship.
- The server routes and corresponding client pages are implemented. See the API route tables in `README.md` and the client route list in the client repository README.

## Home feeds

`GET /api/feed/recent` returns recent reviews and newest members. Authenticated users also see `GET /api/feed/me`, which returns recent reviews by people they follow. Curators see a Home section linking to their recommendation lists.
