import requests

def get_coordinates(city):
    url = f"https://geocoding-api.open-meteo.com/v1/search?name={city}"
    response = requests.get(url)
    data = response.json()

    if "results" not in data:
        return None

    top_result = data["results"][0]

    return top_result["latitude"], top_result["longitude"]


def get_weather(city):

    coords = get_coordinates(city)

    if coords is None:
        return "City not found"

    lat, lon = coords

    url = (
        f"https://api.open-meteo.com/v1/forecast?"
        f"latitude={lat}&longitude={lon}&current_weather=true"
    )

    response = requests.get(url)
    data = response.json()

    return data["current_weather"]