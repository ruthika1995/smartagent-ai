import { evaluate } from 'mathjs';

export const tools = [
  {
    name: 'get_weather',
    description: 'Get current weather for any city',
    parameters: {
      type: 'object',
      properties: {
        city: {
          type: 'string',
          description: 'The name of the city to get weather for',
        },
      },
      required: ['city'],
    },
  },
  {
    name: 'calculate',
    description: 'Evaluate a mathematical expression',
    parameters: {
      type: 'object',
      properties: {
        expression: {
          type: 'string',
          description: 'The math expression to evaluate (e.g. "sqrt(144) + 5^2")',
        },
      },
      required: ['expression'],
    },
  },
  {
    name: 'search_wikipedia',
    description: 'Search Wikipedia for a topic summary',
    parameters: {
      type: 'object',
      properties: {
        topic: {
          type: 'string',
          description: 'The topic to search for on Wikipedia',
        },
      },
      required: ['topic'],
    },
  },
  {
    name: 'convert_currency',
    description: 'Convert amount from one currency to another',
    parameters: {
      type: 'object',
      properties: {
        amount: { type: 'number', description: 'Amount to convert' },
        from: { type: 'string', description: 'Source currency code (e.g. USD)' },
        to: { type: 'string', description: 'Target currency code (e.g. EUR)' },
      },
      required: ['amount', 'from', 'to'],
    },
  },
];

export async function executeTool(name: string, args: any) {
  switch (name) {
    case 'get_weather': {
      const { city } = args;
      // 1. Geocoding
      const geoRes = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
          city
        )}&count=1&language=en&format=json`
      );
      const geoData = await geoRes.json();
      if (!geoData.results || geoData.results.length === 0) {
        return { error: `City "${city}" not found.` };
      }
      const { latitude, longitude, name: cityName } = geoData.results[0];

      // 2. Weather
      const weatherRes = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m`
      );
      const weatherData = await weatherRes.json();
      const current = weatherData.current;

      return {
        city: cityName,
        temperature_celsius: current.temperature_2m,
        humidity: current.relative_humidity_2m,
        wind_speed: current.wind_speed_10m,
        weather_code: current.weather_code,
      };
    }

    case 'calculate': {
      try {
        const result = evaluate(args.expression);
        return { result };
      } catch (error: any) {
        return { error: error.message };
      }
    }

    case 'search_wikipedia': {
      const topic = encodeURIComponent(args.topic);
      const res = await fetch(
        `https://en.wikipedia.org/api/rest_v1/page/summary/${topic}`
      );
      if (!res.ok) return { error: 'Topic not found on Wikipedia.' };
      const data = await res.json();
      return {
        title: data.title,
        summary: data.extract,
        url: data.content_urls.desktop.page,
      };
    }

    case 'convert_currency': {
      const { amount, from, to } = args;
      const res = await fetch(
        `https://api.frankfurter.app/latest?amount=${amount}&from=${from}&to=${to}`
      );
      if (!res.ok) return { error: 'Currency conversion failed.' };
      const data = await res.json();
      return {
        converted_amount: data.rates[to],
        rate: data.rates[to] / amount,
        from_currency: from,
        to_currency: to,
      };
    }

    default:
      return { error: `Tool "${name}" not found.` };
  }
}
