import requests


def get_location_from_ip(ip_address: str) -> str:
    """
    Get location from IP address using a free geolocation API
    Returns country name or 'Unknown' if lookup fails
    """
    if ip_address in ["127.0.0.1", "localhost"]:
        return "Local"
    
    try:
        # Using ip-api.com (free, no API key needed)
        response = requests.get(f"http://ip-api.com/json/{ip_address}", timeout=2)
        if response.status_code == 200:
            data = response.json()
            if data.get("status") == "success":
                country = data.get("country", "Unknown")
                city = data.get("city", "")
                return f"{city}, {country}" if city else country
    except Exception as e:
        print(f"Error getting location: {e}")
    
    return "Unknown"