'use server';
/**
 * @fileOverview A flow to convert coordinates to a human-readable address.
 *
 * - geocode - A function that handles the reverse geocoding process.
 * - GeocodeInput - The input type for the geocode function.
 * - GeocodeOutput - The return type for the geocode function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const GeocodeInputSchema = z.object({
  location: z.object({
    lat: z.number().describe('The latitude.'),
    lng: z.number().describe('The longitude.'),
  }),
});
export type GeocodeInput = z.infer<typeof GeocodeInputSchema>;

const GeocodeOutputSchema = z.object({
  address: z.string().describe('The formatted address.'),
});
export type GeocodeOutput = z.infer<typeof GeocodeOutputSchema>;

export async function geocode(input: GeocodeInput): Promise<GeocodeOutput> {
  return geocodeFlow(input);
}

const reverseGeocode = ai.defineTool(
    {
      name: 'reverseGeocode',
      description: 'Get the address for a given latitude and longitude.',
      inputSchema: GeocodeInputSchema,
      outputSchema: GeocodeOutputSchema,
    },
    async ({ location }) => {
        const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
        if (!apiKey) {
            throw new Error("Google Maps API key is not configured.");
        }
        const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${location.lat},${location.lng}&key=${apiKey}`;
        const response = await fetch(url);
        const data = await response.json();

        if (data.status !== 'OK' || !data.results || data.results.length === 0) {
            throw new Error('Geocoding failed: ' + data.status);
        }

        return { address: data.results[0].formatted_address };
    }
  );


const geocodeFlow = ai.defineFlow(
  {
    name: 'geocodeFlow',
    inputSchema: GeocodeInputSchema,
    outputSchema: GeocodeOutputSchema,
    tools: [reverseGeocode]
  },
  async (input) => {
    return reverseGeocode(input);
  }
);
