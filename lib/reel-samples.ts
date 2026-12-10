// Real public-domain photographs for the reel maker's built-in sample set
// ("Try with sample photos"). Sourced from Wikimedia Commons — nothing here is
// made by the page — and each photo is credited where the set is offered, as
// its licence asks. Never NC/ND, never a famous commercial work.
export type ReelSamplePhoto = {
  file: string;
  title: string;
  creator: string;
  licence: string;
  sourceUrl: string;
};

export const REEL_SAMPLES: ReelSamplePhoto[] = [
  {
    file: "reel-sample-1.jpg",
    title: "Fireworks illuminate the night sky aboard Naval Station Pearl Harbor during a 4th of July celebration",
    creator: "U.S. Navy photo by Mass Communication Specialist 1st Class Jason Swink",
    licence: "Public domain",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:US_Navy_080704-N-0641S-091_Fireworks_illuminate_the_night_sky_aboard_Naval_Station_Pearl_Harbor_during_a_4th_of_July_celebration.jpg",
  },
  {
    file: "reel-sample-2.jpg",
    title: "A fireworks display illuminates the night sky over Naval Station Pearl Harbor",
    creator: "U.S. Navy photo by Chief Mass Communication Specialist David Rush",
    licence: "Public domain",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:US_Navy_070704-N-0879R-014_A_fireworks_display_illuminates_the_night_sky_over_Naval_Station_Pearl_Harbor.jpg",
  },
  {
    file: "reel-sample-3.jpg",
    title: "Fireworks display illuminates the night sky over the Pearl Harbor Memorial",
    creator: "U.S. Navy photo by Mass Communication Specialist 1st Class Jason Swink",
    licence: "Public domain",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:US_Navy_090704-N-0641S-074_Fireworks_display_illuminates_the_night_sky_over_the_Pearl_Harbor_Memorial.jpg",
  },
  {
    file: "reel-sample-4.jpg",
    title: "Fireworks lighting up the night sky overlooking the Washington Monument and the Reflecting Pool",
    creator: "Abbie Rowe",
    licence: "Public domain",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Photograph_of_fireworks_lighting_up_the_night_sky_overlooking_the_Washington_Monument_and_the_Reflecting_Pool,_during..._-_NARA_-_200069.jpg",
  },
];
