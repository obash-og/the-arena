# Team and Venue Seeding Script

## Overview

The `seed_teams_venues` management command populates the Team and Venue tables with realistic development data for all 5 supported leagues.

## Usage

### Basic Seeding

To seed the database with realistic team and venue data:

```bash
docker-compose run backend python manage.py seed_teams_venues
```

This will create:
- **EPL (English Premier League)**: 20 teams and 20 venues
- **LAL (La Liga)**: 20 teams and 20 venues
- **SA (Serie A)**: 20 teams and 18 venues
- **BL (Bundesliga)**: 18 teams and 18 venues
- **L1 (Ligue 1)**: 18 teams and 18 venues

### Clear and Reseed

To clear existing teams and venues before seeding (use with caution):

```bash
docker-compose run backend python manage.py seed_teams_venues --clear
```

**Note**: This will fail if there are existing Game records that reference teams or venues, as the foreign keys are protected. This is intentional to prevent data loss.

## Data Included

### Teams
Each team includes:
- Name (e.g., "Arsenal", "Real Madrid")
- League association
- Home venue reference
- Proper league-specific teams for each competition

### Venues
Each venue includes:
- Name (e.g., "Emirates Stadium", "Santiago Bernabéu")
- City
- Country
- Capacity
- League association

### Associations
Teams are automatically associated with their home venues based on real-world data.

## Examples

### EPL Teams
- Arsenal → Emirates Stadium
- Manchester United → Old Trafford
- Liverpool → Anfield
- Chelsea → Stamford Bridge

### La Liga Teams
- Real Madrid → Santiago Bernabéu
- Barcelona → Spotify Camp Nou
- Atlético Madrid → Cívitas Metropolitano

### Serie A Teams
- Juventus → Allianz Stadium
- Inter Milan → San Siro
- AC Milan → San Siro (shared venue)

### Bundesliga Teams
- Bayern Munich → Allianz Arena
- Borussia Dortmund → Signal Iduna Park

### Ligue 1 Teams
- Paris Saint-Germain → Parc des Princes
- Olympique Lyonnais → Groupama Stadium
- Olympique de Marseille → Stade Vélodrome

## When to Use

- **Development**: Populate a fresh database with realistic data for testing
- **Testing**: Create consistent test data across environments
- **Demos**: Showcase the application with real team names and venues

## Related Commands

- `populate_teams_venues`: Extracts teams and venues from existing Game records
- `populate_game_fks`: Populates foreign key references in Game records

## Notes

- The script uses `get_or_create()` to avoid duplicates
- Existing teams and venues are not modified
- All data is based on the 2024-2025 season
- Venue capacities are approximate and based on official stadium data
