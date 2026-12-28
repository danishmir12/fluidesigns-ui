/** The three annotators, shared by the playgrounds so they tell the same story. */
const photo = (id: string, w = 96) => `https://images.unsplash.com/${id}?w=${w}&h=${w}&fit=crop&crop=faces&q=70`;

export interface SamplePerson {
  id: string;
  name: string;
  avatarUrl?: string;
  role: string;
}

export const PEOPLE: SamplePerson[] = [
  { id: "ao", name: "Amara Okafor", role: "Senior annotator", avatarUrl: photo("photo-1544005313-94ddf0286df2") },
  { id: "kw", name: "Kenji Watanabe", role: "Annotator", avatarUrl: photo("photo-1500648767791-00dcc994a43e") },
  { id: "lr", name: "Lucía Romero", role: "Annotator", avatarUrl: photo("photo-1438761681033-6461ffad8d80") },
];
