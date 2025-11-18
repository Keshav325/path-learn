'use server';
/**
 * @fileOverview A flow to describe what's around a given location.
 *
 * - whatsAround - A function that finds nearby places and describes them.
 * - WhatsAroundInput - The input type for the whatsAround function.
 * - WhatsAroundOutput - The return type for the whatsAround function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const WhatsAroundInputSchema = z.object({
  location: z.object({
    lat: z.number().describe('The latitude.'),
    lng: z.number().describe('The longitude.'),
  }),
});
export type WhatsAroundInput = z.infer<typeof WhatsAroundInputSchema>;

const WhatsAroundOutputSchema = z.object({
  summary: z.string().describe('A descriptive summary of nearby places.'),
});
export type WhatsAroundOutput = z.infer<typeof WhatsAroundOutputSchema>;

export async function whatsAround(
  input: WhatsAroundInput
): Promise<WhatsAroundOutput> {
  return whatsAroundFlow(input);
}

const findNearbyPlaces = ai.defineTool(
  {
    name: 'findNearbyPlaces',
    description: 'Finds nearby points of interest for a given location.',
    inputSchema: z.object({
      location: z.object({
        lat: z.number(),
        lng: z.number(),
      }),
      radius: z.number().describe('The search radius in meters.'),
      type: z
        .string()
        .describe(
          'The type of place to search for (e.g., cafe, bus_station, store).'
        ),
    }),
    outputSchema: z.object({
      places: z
        .array(
          z.object({
            name: z.string(),
            types: z.array(z.string()),
            vicinity: z.string(),
          })
        )
        .describe('A list of nearby places.'),
    }),
  },
  async ({ location, radius, type }) => {
    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
    if (!apiKey) {
      throw new Error('Google Maps API key is not configured.');
    }
    const url = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${location.lat},${location.lng}&radius=${radius}&type=${type}&key=${apiKey}`;

    const response = await fetch(url);
    const data = await response.json();

    if (data.status !== 'OK') {
      console.error('Places API Error:', data.status, data.error_message);
      return { places: [] };
    }

    const places = data.results.slice(0, 5).map((p: any) => ({
      name: p.name,
      types: p.types,
      vicinity: p.vicinity,
    }));

    return { places };
  }
);

const whatsAroundFlow = ai.defineFlow(
  {
    name: 'whatsAroundFlow',
    inputSchema: WhatsAroundInputSchema,
    outputSchema: WhatsAroundOutputSchema,
    tools: [findNearbyPlaces],
  },
  async ({ location }) => {
    const prompt = `You are a helpful assistant for visually impaired users. Your task is to provide a concise and clear summary of the immediate surroundings.
        Based on the user's location at latitude ${location.lat} and longitude ${location.lng}, describe what is nearby.
        Focus on important and useful places like cafes, stores, bus stops, and restaurants.
        Keep the summary to a few sentences. Be descriptive but not overly verbose. For example: "To your right, there is a coffee shop called 'The Daily Grind'. Across the street, you'll find a bus stop. A small grocery store is about 50 meters ahead."
        Use the findNearbyPlaces tool to get information. Search for a few different types of places to provide a good overview.`;

    const { output } = await ai.generate({
      prompt,
      model: 'googleai/gemini-2.5-flash',
    });

    return { summary: output! };
  }
);
