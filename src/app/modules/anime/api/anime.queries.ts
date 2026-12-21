import {
  filterMappings,
  filterTypes,
  listEntryFields,
  mediaFieldsWithRelations,
  pageInfoFields,
} from '../../media/api/media.queries';

/* fields */

const animeFields = `${mediaFieldsWithRelations}
  duration
  episodes
  studios(isMain: true) {
    nodes {
      name
    }
  }
`;

const animeListEntryFields = `${listEntryFields}
  media {
    ${animeFields}
  }
`;

/* queries */

export const animeSearchQuery = `
  query (
    ${filterTypes.media}
    ${filterTypes.page}
  ) {
    Page (
      ${filterMappings.page}
    ) {
      pageInfo {
        ${pageInfoFields}
      }
      media (
        ${filterMappings.media}
      ) {
        ${animeFields}
      }
    }
  }
`;

export const animeListQuery = `
  query (
    ${filterTypes.mediaCollection}
  ) {
    MediaListCollection (
      ${filterMappings.mediaCollection}
    ) {
      lists {
        entries {
          ${animeListEntryFields}
        }
      }
    }
  }
`;

export const animeRecommendationsQuery = `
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
            ${animeFields}
          }
        }
      }
    }
  }
`;

export const toggleFavouriteAnimeEntryQuery = `
  mutation (
    $animeId: Int
  ) {
    ToggleFavourite (
      animeId: $animeId
    ) {
      anime {
        nodes {
          id
          title {
            romaji
            english
          }
        }
      }
    }
  }
`;
