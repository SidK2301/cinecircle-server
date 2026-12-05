# Design

CineCircle uses a local MongoDB database for users, follows, reviews, watchlists, and recommendation lists. TMDB provides remote movie search and details. The Express service stores thin movie records for local references.

```mermaid
classDiagram
direction LR
class User {
  +String _id
  +String username
  +String passwordHash
  +String firstName
  +String lastName
  +String email
  +String phone
  +String role
  +String status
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
  +Date releaseDate
  +String[] genres
}
class Review {
  +String authorId
  +String movieId
  +Number rating
  +String text
  +Date createdAt
}
class RecommendationList {
  +String curatorId
  +String title
  +String description
  +Array items
}
class WatchlistItem {
  +String userId
  +String movieId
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

- `User`, its three Mongoose discriminators, and `Follow` are implemented. The database stores the password hash in the `password` field. Follow pairs are unique and use string user IDs.
- `Movie`, `Review`, `WatchlistItem`, and `RecommendationList` describe the next implementation stage. Confirm planned field names in the API contract before integrating.
- List items embed a movie reference, optional note, and order. Only Curators can create and edit lists. Ownership stays attached to the user after demotion so their published lists remain readable.
- `Follow` models a many-to-many relationship between users. `WatchlistItem` models a many-to-many relationship between users and movies. Embedded list items model a many-to-many relationship between recommendation lists and movies.
