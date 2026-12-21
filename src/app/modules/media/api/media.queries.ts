export const filterTypes: Record<string, string> = {};
export const filterMappings: Record<string, string> = {};

/* filters */

filterTypes.page = `
  $page: Int,
  $perPage: Int
`;
filterMappings.page = `
  page: $page,
  perPage: $perPage
`;

filterTypes.mediaCollection = `
  $mediaType: MediaType,
  $sort: [MediaListSort],
  $userId: Int!
`;
filterMappings.mediaCollection = `
  sort: $sort,
  type: $mediaType,
  userId: $userId
`;

filterTypes.listMediaCollection = `${filterTypes.mediaCollection}
  $statusIn: [MediaListStatus],
  $statusNotIn: [MediaListStatus]
`;
filterMappings.listMediaCollection = `${filterMappings.mediaCollection}
  status_in: $statusIn,
  status_not_in: $statusNotIn
`;

filterTypes.media = `
  $adultContent: Boolean,
  $averageScoreGreaterThan: Int,
  $averageScoreSmallerThan: Int,
  $countryOfOrigin: CountryCode,
  $endDateGreaterThan: FuzzyDateInt,
  $endDateSmallerThan: FuzzyDateInt,
  $formatIn: [MediaFormat],
  $formatNotIn: [MediaFormat],
  $genreIn: [String],
  $genreNotIn: [String],
  $id: Int,
  $idIn: [Int],
  $idNotIn: [Int],
  $mediaType: MediaType,
  $onList: Boolean,
  $search: String,
  $sort: [MediaSort],
  $sourceIn: [MediaSource],
  $startDateGreaterThan: FuzzyDateInt,
  $startDateSmallerThan: FuzzyDateInt,
  $status: MediaStatus,
  $statusIn: [MediaStatus],
  $statusNotIn: [MediaStatus],
  $tagIn: [String],
  $tagNotIn: [String]
`;
filterMappings.media = `
  averageScore_greater: $averageScoreGreaterThan,
  averageScore_lesser: $averageScoreSmallerThan,
  countryOfOrigin: $countryOfOrigin,
  endDate_greater: $endDateGreaterThan,
  endDate_lesser: $endDateSmallerThan,
  format_in: $formatIn,
  format_not_in: $formatNotIn,
  genre_in: $genreIn,
  genre_not_in: $genreNotIn,
  id: $id,
  id_in: $idIn,
  id_not_in: $idNotIn,
  isAdult: $adultContent,
  onList: $onList,
  search: $search,
  sort: $sort,
  source_in: $sourceIn,
  startDate_greater: $startDateGreaterThan,
  startDate_lesser: $startDateSmallerThan,
  status: $status,
  status_in: $statusIn,
  status_not_in: $statusNotIn,
  tag_in: $tagIn,
  tag_not_in: $tagNotIn,
  type: $mediaType
`;

/* fields */

export const pageInfoFields = `
  currentPage
  hasNextPage
  lastPage
  perPage
  total
`;

export const listEntryFields = `
  id
  scoreRaw: score (format: POINT_100)
  progress
  repeat
  status
  updatedAt
`;

export const basicMediaFields = `
  id
  mediaListEntry {
    ${listEntryFields}
  }
`;

export const mediaFields = `${basicMediaFields}
  averageScore
  countryOfOrigin
  coverImage {
    large
    medium
  }
  description
  format
  genres
  id
  startDate {
    year
    month
    day
  }
  endDate {
    year
    month
    day
  }
  meanScore
  status
  source (version: 3)
  synonyms
  stats {
    scoreDistribution {
      amount
      score
    }
  }
  tags {
    description
    isMediaSpoiler
    name
  }
  title {
    romaji
    english
  }
  type
`;

export const combinedMediaFields = `${mediaFields}
  chapters
  duration
  episodes
  staff(perPage: 3) {
    edges {
      role
      node {
        name {
          full
        }
      }
    }
  }
  studios(isMain: true) {
    nodes {
      name
    }
  }
  volumes
`;

export const mediaFieldsWithRelations = `${mediaFields}
  relations {
    edges {
      relationType (version: 3)
      node {
        ${combinedMediaFields}
      }
    }
  }
`;

/* queries */

export const genresQuery = `
  {
    GenreCollection
  }
`;

export const tagsQuery = `
  {
    MediaTagCollection {
      name
      description
      isAdult
      isMediaSpoiler
    }
  }
`;

export const userQuery = `
  {
    Viewer {
      avatar {
        large
      }
      id
      name
      options {
        displayAdultContent
      }
      stats {
        favouredGenresOverview {
          amount
          genre
          meanScore
          timeWatched
        }
        watchedTime
      }
    }
  }
`;

export const validateTokenQuery = `
  {
    Viewer {
      id
    }
  }
`;

export const relatedMediaIdsQuery = `
  query (
    ${filterTypes.listMediaCollection}
  ) {
    MediaListCollection (
      ${filterMappings.listMediaCollection}
    ) {
      lists {
        entries {
          status
          media {
            relations {
              edges {
                node {
                  id
                }
                relationType
              }
            }
          }
        }
      }
    }
  }
`;

export const mediaRecommendationsQuery = `
  query (
    $id: Int,
    $page: Int,
    $perPage: Int,
    $sort: [RecommendationSort]
  ) {
    Media (id: $id) {
      recommendations (
        page: $page,
        perPage: $perPage,
        sort: $sort
      ) {
        pageInfo {
          ${pageInfoFields}
        }
        nodes {
          mediaRecommendation {
            ${mediaFields}
          }
        }
      }
    }
  }
`;

export const listMediaIdsQuery = `
  query (
    ${filterTypes.mediaCollection}
  ) {
    MediaListCollection (
      ${filterMappings.mediaCollection}
    ) {
      lists {
        entries {
          status
          media {
            id
          }
        }
      }
    }
  }
`;

export const listFavouritesQuery = `
  query (
    ${filterTypes.mediaCollection}
  ) {
    MediaListCollection (
      ${filterMappings.mediaCollection}
    ) {
      lists {
        entries {
          media {
            id
            isFavourite
          }
        }
      }
    }
  }
`;

export const saveListEntryQuery = `
  mutation (
    $mediaId: Int,
    $progress: Int,
    $repeat: Int,
    $scoreRaw: Int,
    $status: MediaListStatus
  ) {
    SaveMediaListEntry (
      mediaId: $mediaId,
      progress: $progress,
      repeat: $repeat,
      scoreRaw: $scoreRaw,
      status: $status
      ) {
        ${listEntryFields}
      }
    }
  `;

export const deleteListEntryQuery = `
  mutation (
    $id: Int
  ) {
    DeleteMediaListEntry (id: $id) {
      deleted
    }
  }
`;
