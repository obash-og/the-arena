from django.core.management.base import BaseCommand
from django.db import transaction
from gamification.models import Team, Venue
from communities.models import League


class Command(BaseCommand):
    help = 'Seed Team and Venue tables with realistic development data for all 5 leagues'

    def add_arguments(self, parser):
        parser.add_argument(
            '--clear',
            action='store_true',
            help='Clear existing teams and venues before seeding',
        )

    def handle(self, *args, **options):
        """
        Populate Team and Venue tables with realistic data for development.
        Includes ~20 teams and ~20 venues per league for all 5 leagues.
        """
        clear_existing = options['clear']
        
        if clear_existing:
            self.stdout.write(
                self.style.WARNING('Clearing existing teams and venues...')
            )
            try:
                with transaction.atomic():
                    Team.objects.all().delete()
                    Venue.objects.all().delete()
                self.stdout.write(self.style.SUCCESS('Cleared successfully\n'))
            except Exception as e:
                self.stdout.write(
                    self.style.ERROR(
                        f'Cannot clear existing data: {str(e)}\n'
                        'This is likely because there are Game records referencing teams/venues.\n'
                        'The script will continue and only create new teams/venues that don\'t exist.\n'
                    )
                )
        
        self.stdout.write('Starting data seeding for development...\n')
        
        # Get all leagues
        leagues = {league.code: league for league in League.objects.all()}
        
        if len(leagues) != 5:
            self.stdout.write(
                self.style.ERROR(
                    f'Expected 5 leagues, found {len(leagues)}. '
                    'Please ensure all leagues are created first.'
                )
            )
            return
        
        # Seed data for each league
        total_teams = 0
        total_venues = 0
        
        for league_code in ['EPL', 'LAL', 'SA', 'BL', 'L1']:
            league = leagues[league_code]
            self.stdout.write(f'\nSeeding {league.name} ({league_code})...')
            
            teams_created, venues_created = self._seed_league(league)
            total_teams += teams_created
            total_venues += venues_created
            
            self.stdout.write(
                self.style.SUCCESS(
                    f'  Created {teams_created} teams and {venues_created} venues'
                )
            )
        
        # Summary
        self.stdout.write(
            self.style.SUCCESS(
                f'\nSeeding completed successfully!'
                f'\nTotal: {total_teams} teams and {total_venues} venues created'
            )
        )

    def _seed_league(self, league):
        """
        Seed teams and venues for a specific league.
        
        Args:
            league: League object
            
        Returns:
            tuple: (teams_created, venues_created)
        """
        teams_data = self._get_teams_data(league.code)
        venues_data = self._get_venues_data(league.code)
        
        teams_created = 0
        venues_created = 0
        
        with transaction.atomic():
            # Create venues first
            venue_objects = {}
            for venue_data in venues_data:
                venue, created = Venue.objects.get_or_create(
                    name=venue_data['name'],
                    league=league,
                    defaults={
                        'city': venue_data['city'],
                        'country': venue_data['country'],
                        'capacity': venue_data.get('capacity'),
                    }
                )
                venue_objects[venue_data['name']] = venue
                if created:
                    venues_created += 1
            
            # Create teams and associate with venues
            for team_data in teams_data:
                home_venue = venue_objects.get(team_data.get('home_venue'))
                
                team, created = Team.objects.get_or_create(
                    name=team_data['name'],
                    defaults={
                        'league': league,
                        'home_venue': home_venue,
                    }
                )
                if created:
                    teams_created += 1
        
        return teams_created, venues_created

    def _get_teams_data(self, league_code):
        """Get team data for a specific league"""
        teams = {
            'EPL': [
                {'name': 'Arsenal', 'home_venue': 'Emirates Stadium'},
                {'name': 'Aston Villa', 'home_venue': 'Villa Park'},
                {'name': 'Bournemouth', 'home_venue': 'Vitality Stadium'},
                {'name': 'Brentford', 'home_venue': 'Gtech Community Stadium'},
                {'name': 'Brighton & Hove Albion', 'home_venue': 'Amex Stadium'},
                {'name': 'Chelsea', 'home_venue': 'Stamford Bridge'},
                {'name': 'Crystal Palace', 'home_venue': 'Selhurst Park'},
                {'name': 'Everton', 'home_venue': 'Goodison Park'},
                {'name': 'Fulham', 'home_venue': 'Craven Cottage'},
                {'name': 'Ipswich Town', 'home_venue': 'Portman Road'},
                {'name': 'Leicester City', 'home_venue': 'King Power Stadium'},
                {'name': 'Liverpool', 'home_venue': 'Anfield'},
                {'name': 'Manchester City', 'home_venue': 'Etihad Stadium'},
                {'name': 'Manchester United', 'home_venue': 'Old Trafford'},
                {'name': 'Newcastle United', 'home_venue': 'St James\' Park'},
                {'name': 'Nottingham Forest', 'home_venue': 'City Ground'},
                {'name': 'Southampton', 'home_venue': 'St Mary\'s Stadium'},
                {'name': 'Tottenham Hotspur', 'home_venue': 'Tottenham Hotspur Stadium'},
                {'name': 'West Ham United', 'home_venue': 'London Stadium'},
                {'name': 'Wolverhampton Wanderers', 'home_venue': 'Molineux Stadium'},
            ],
            'LAL': [
                {'name': 'Athletic Bilbao', 'home_venue': 'San Mamés'},
                {'name': 'Atlético Madrid', 'home_venue': 'Cívitas Metropolitano'},
                {'name': 'Barcelona', 'home_venue': 'Spotify Camp Nou'},
                {'name': 'Celta Vigo', 'home_venue': 'Balaídos'},
                {'name': 'Deportivo Alavés', 'home_venue': 'Mendizorrotza'},
                {'name': 'Getafe', 'home_venue': 'Coliseum Alfonso Pérez'},
                {'name': 'Girona', 'home_venue': 'Estadi Montilivi'},
                {'name': 'Las Palmas', 'home_venue': 'Estadio Gran Canaria'},
                {'name': 'Leganés', 'home_venue': 'Butarque'},
                {'name': 'Mallorca', 'home_venue': 'Son Moix'},
                {'name': 'Osasuna', 'home_venue': 'El Sadar'},
                {'name': 'Rayo Vallecano', 'home_venue': 'Vallecas'},
                {'name': 'Real Betis', 'home_venue': 'Benito Villamarín'},
                {'name': 'Real Madrid', 'home_venue': 'Santiago Bernabéu'},
                {'name': 'Real Sociedad', 'home_venue': 'Reale Arena'},
                {'name': 'Real Valladolid', 'home_venue': 'José Zorrilla'},
                {'name': 'Sevilla', 'home_venue': 'Ramón Sánchez Pizjuán'},
                {'name': 'Valencia', 'home_venue': 'Mestalla'},
                {'name': 'Villarreal', 'home_venue': 'Estadio de la Cerámica'},
                {'name': 'Espanyol', 'home_venue': 'RCDE Stadium'},
            ],
            'SA': [
                {'name': 'Atalanta', 'home_venue': 'Gewiss Stadium'},
                {'name': 'Bologna', 'home_venue': 'Stadio Renato Dall\'Ara'},
                {'name': 'Cagliari', 'home_venue': 'Unipol Domus'},
                {'name': 'Como', 'home_venue': 'Stadio Giuseppe Sinigaglia'},
                {'name': 'Empoli', 'home_venue': 'Stadio Carlo Castellani'},
                {'name': 'Fiorentina', 'home_venue': 'Stadio Artemio Franchi'},
                {'name': 'Genoa', 'home_venue': 'Stadio Luigi Ferraris'},
                {'name': 'Hellas Verona', 'home_venue': 'Stadio Marcantonio Bentegodi'},
                {'name': 'Inter Milan', 'home_venue': 'San Siro'},
                {'name': 'Juventus', 'home_venue': 'Allianz Stadium'},
                {'name': 'Lazio', 'home_venue': 'Stadio Olimpico'},
                {'name': 'Lecce', 'home_venue': 'Stadio Via del Mare'},
                {'name': 'AC Milan', 'home_venue': 'San Siro'},
                {'name': 'Monza', 'home_venue': 'U-Power Stadium'},
                {'name': 'Napoli', 'home_venue': 'Stadio Diego Armando Maradona'},
                {'name': 'Parma', 'home_venue': 'Stadio Ennio Tardini'},
                {'name': 'Roma', 'home_venue': 'Stadio Olimpico'},
                {'name': 'Torino', 'home_venue': 'Stadio Olimpico Grande Torino'},
                {'name': 'Udinese', 'home_venue': 'Bluenergy Stadium'},
                {'name': 'Venezia', 'home_venue': 'Stadio Pier Luigi Penzo'},
            ],
            'BL': [
                {'name': 'FC Augsburg', 'home_venue': 'WWK Arena'},
                {'name': 'Bayer Leverkusen', 'home_venue': 'BayArena'},
                {'name': 'Bayern Munich', 'home_venue': 'Allianz Arena'},
                {'name': 'Borussia Dortmund', 'home_venue': 'Signal Iduna Park'},
                {'name': 'Borussia Mönchengladbach', 'home_venue': 'Borussia-Park'},
                {'name': 'Eintracht Frankfurt', 'home_venue': 'Deutsche Bank Park'},
                {'name': 'SC Freiburg', 'home_venue': 'Europa-Park Stadion'},
                {'name': 'FC Heidenheim', 'home_venue': 'Voith-Arena'},
                {'name': 'TSG Hoffenheim', 'home_venue': 'PreZero Arena'},
                {'name': 'Holstein Kiel', 'home_venue': 'Holstein-Stadion'},
                {'name': 'RB Leipzig', 'home_venue': 'Red Bull Arena'},
                {'name': '1. FSV Mainz 05', 'home_venue': 'Mewa Arena'},
                {'name': 'FC St. Pauli', 'home_venue': 'Millerntor-Stadion'},
                {'name': 'VfB Stuttgart', 'home_venue': 'MHPArena'},
                {'name': 'Union Berlin', 'home_venue': 'Stadion An der Alten Försterei'},
                {'name': 'VfL Bochum', 'home_venue': 'Vonovia Ruhrstadion'},
                {'name': 'Werder Bremen', 'home_venue': 'Weserstadion'},
                {'name': 'VfL Wolfsburg', 'home_venue': 'Volkswagen Arena'},
            ],
            'L1': [
                {'name': 'Angers SCO', 'home_venue': 'Stade Raymond Kopa'},
                {'name': 'AJ Auxerre', 'home_venue': 'Stade de l\'Abbé-Deschamps'},
                {'name': 'Stade Brestois 29', 'home_venue': 'Stade Francis-Le Blé'},
                {'name': 'Le Havre AC', 'home_venue': 'Stade Océane'},
                {'name': 'RC Lens', 'home_venue': 'Stade Bollaert-Delelis'},
                {'name': 'Lille OSC', 'home_venue': 'Stade Pierre-Mauroy'},
                {'name': 'Olympique Lyonnais', 'home_venue': 'Groupama Stadium'},
                {'name': 'Olympique de Marseille', 'home_venue': 'Stade Vélodrome'},
                {'name': 'AS Monaco', 'home_venue': 'Stade Louis II'},
                {'name': 'Montpellier HSC', 'home_venue': 'Stade de la Mosson'},
                {'name': 'FC Nantes', 'home_venue': 'Stade de la Beaujoire'},
                {'name': 'OGC Nice', 'home_venue': 'Allianz Riviera'},
                {'name': 'Paris Saint-Germain', 'home_venue': 'Parc des Princes'},
                {'name': 'Stade de Reims', 'home_venue': 'Stade Auguste-Delaune'},
                {'name': 'Stade Rennais FC', 'home_venue': 'Roazhon Park'},
                {'name': 'AS Saint-Étienne', 'home_venue': 'Stade Geoffroy-Guichard'},
                {'name': 'RC Strasbourg Alsace', 'home_venue': 'Stade de la Meinau'},
                {'name': 'Toulouse FC', 'home_venue': 'Stadium de Toulouse'},
            ],
        }
        return teams.get(league_code, [])

    def _get_venues_data(self, league_code):
        """Get venue data for a specific league"""
        venues = {
            'EPL': [
                {'name': 'Emirates Stadium', 'city': 'London', 'country': 'England', 'capacity': 60704},
                {'name': 'Villa Park', 'city': 'Birmingham', 'country': 'England', 'capacity': 42640},
                {'name': 'Vitality Stadium', 'city': 'Bournemouth', 'country': 'England', 'capacity': 11329},
                {'name': 'Gtech Community Stadium', 'city': 'London', 'country': 'England', 'capacity': 17250},
                {'name': 'Amex Stadium', 'city': 'Brighton', 'country': 'England', 'capacity': 31800},
                {'name': 'Stamford Bridge', 'city': 'London', 'country': 'England', 'capacity': 40341},
                {'name': 'Selhurst Park', 'city': 'London', 'country': 'England', 'capacity': 25486},
                {'name': 'Goodison Park', 'city': 'Liverpool', 'country': 'England', 'capacity': 39414},
                {'name': 'Craven Cottage', 'city': 'London', 'country': 'England', 'capacity': 29600},
                {'name': 'Portman Road', 'city': 'Ipswich', 'country': 'England', 'capacity': 30311},
                {'name': 'King Power Stadium', 'city': 'Leicester', 'country': 'England', 'capacity': 32261},
                {'name': 'Anfield', 'city': 'Liverpool', 'country': 'England', 'capacity': 61276},
                {'name': 'Etihad Stadium', 'city': 'Manchester', 'country': 'England', 'capacity': 53400},
                {'name': 'Old Trafford', 'city': 'Manchester', 'country': 'England', 'capacity': 74310},
                {'name': 'St James\' Park', 'city': 'Newcastle', 'country': 'England', 'capacity': 52305},
                {'name': 'City Ground', 'city': 'Nottingham', 'country': 'England', 'capacity': 30445},
                {'name': 'St Mary\'s Stadium', 'city': 'Southampton', 'country': 'England', 'capacity': 32384},
                {'name': 'Tottenham Hotspur Stadium', 'city': 'London', 'country': 'England', 'capacity': 62850},
                {'name': 'London Stadium', 'city': 'London', 'country': 'England', 'capacity': 62500},
                {'name': 'Molineux Stadium', 'city': 'Wolverhampton', 'country': 'England', 'capacity': 31750},
            ],
            'LAL': [
                {'name': 'San Mamés', 'city': 'Bilbao', 'country': 'Spain', 'capacity': 53289},
                {'name': 'Cívitas Metropolitano', 'city': 'Madrid', 'country': 'Spain', 'capacity': 68456},
                {'name': 'Spotify Camp Nou', 'city': 'Barcelona', 'country': 'Spain', 'capacity': 99354},
                {'name': 'Balaídos', 'city': 'Vigo', 'country': 'Spain', 'capacity': 29000},
                {'name': 'Mendizorrotza', 'city': 'Vitoria-Gasteiz', 'country': 'Spain', 'capacity': 19840},
                {'name': 'Coliseum Alfonso Pérez', 'city': 'Getafe', 'country': 'Spain', 'capacity': 17393},
                {'name': 'Estadi Montilivi', 'city': 'Girona', 'country': 'Spain', 'capacity': 14624},
                {'name': 'Estadio Gran Canaria', 'city': 'Las Palmas', 'country': 'Spain', 'capacity': 32400},
                {'name': 'Butarque', 'city': 'Leganés', 'country': 'Spain', 'capacity': 12454},
                {'name': 'Son Moix', 'city': 'Palma', 'country': 'Spain', 'capacity': 23142},
                {'name': 'El Sadar', 'city': 'Pamplona', 'country': 'Spain', 'capacity': 23576},
                {'name': 'Vallecas', 'city': 'Madrid', 'country': 'Spain', 'capacity': 14708},
                {'name': 'Benito Villamarín', 'city': 'Seville', 'country': 'Spain', 'capacity': 60720},
                {'name': 'Santiago Bernabéu', 'city': 'Madrid', 'country': 'Spain', 'capacity': 81044},
                {'name': 'Reale Arena', 'city': 'San Sebastián', 'country': 'Spain', 'capacity': 39500},
                {'name': 'José Zorrilla', 'city': 'Valladolid', 'country': 'Spain', 'capacity': 27846},
                {'name': 'Ramón Sánchez Pizjuán', 'city': 'Seville', 'country': 'Spain', 'capacity': 43883},
                {'name': 'Mestalla', 'city': 'Valencia', 'country': 'Spain', 'capacity': 49430},
                {'name': 'Estadio de la Cerámica', 'city': 'Villarreal', 'country': 'Spain', 'capacity': 23500},
                {'name': 'RCDE Stadium', 'city': 'Barcelona', 'country': 'Spain', 'capacity': 40500},
            ],
            'SA': [
                {'name': 'Gewiss Stadium', 'city': 'Bergamo', 'country': 'Italy', 'capacity': 24950},
                {'name': 'Stadio Renato Dall\'Ara', 'city': 'Bologna', 'country': 'Italy', 'capacity': 36462},
                {'name': 'Unipol Domus', 'city': 'Cagliari', 'country': 'Italy', 'capacity': 16233},
                {'name': 'Stadio Giuseppe Sinigaglia', 'city': 'Como', 'country': 'Italy', 'capacity': 13602},
                {'name': 'Stadio Carlo Castellani', 'city': 'Empoli', 'country': 'Italy', 'capacity': 16800},
                {'name': 'Stadio Artemio Franchi', 'city': 'Florence', 'country': 'Italy', 'capacity': 43147},
                {'name': 'Stadio Luigi Ferraris', 'city': 'Genoa', 'country': 'Italy', 'capacity': 36599},
                {'name': 'Stadio Marcantonio Bentegodi', 'city': 'Verona', 'country': 'Italy', 'capacity': 39211},
                {'name': 'San Siro', 'city': 'Milan', 'country': 'Italy', 'capacity': 75817},
                {'name': 'Allianz Stadium', 'city': 'Turin', 'country': 'Italy', 'capacity': 41507},
                {'name': 'Stadio Olimpico', 'city': 'Rome', 'country': 'Italy', 'capacity': 70634},
                {'name': 'Stadio Via del Mare', 'city': 'Lecce', 'country': 'Italy', 'capacity': 33876},
                {'name': 'U-Power Stadium', 'city': 'Monza', 'country': 'Italy', 'capacity': 18568},
                {'name': 'Stadio Diego Armando Maradona', 'city': 'Naples', 'country': 'Italy', 'capacity': 54726},
                {'name': 'Stadio Ennio Tardini', 'city': 'Parma', 'country': 'Italy', 'capacity': 27906},
                {'name': 'Stadio Olimpico Grande Torino', 'city': 'Turin', 'country': 'Italy', 'capacity': 27994},
                {'name': 'Bluenergy Stadium', 'city': 'Udine', 'country': 'Italy', 'capacity': 25144},
                {'name': 'Stadio Pier Luigi Penzo', 'city': 'Venice', 'country': 'Italy', 'capacity': 11150},
            ],
            'BL': [
                {'name': 'WWK Arena', 'city': 'Augsburg', 'country': 'Germany', 'capacity': 30660},
                {'name': 'BayArena', 'city': 'Leverkusen', 'country': 'Germany', 'capacity': 30210},
                {'name': 'Allianz Arena', 'city': 'Munich', 'country': 'Germany', 'capacity': 75024},
                {'name': 'Signal Iduna Park', 'city': 'Dortmund', 'country': 'Germany', 'capacity': 81365},
                {'name': 'Borussia-Park', 'city': 'Mönchengladbach', 'country': 'Germany', 'capacity': 54057},
                {'name': 'Deutsche Bank Park', 'city': 'Frankfurt', 'country': 'Germany', 'capacity': 51500},
                {'name': 'Europa-Park Stadion', 'city': 'Freiburg', 'country': 'Germany', 'capacity': 34700},
                {'name': 'Voith-Arena', 'city': 'Heidenheim', 'country': 'Germany', 'capacity': 15000},
                {'name': 'PreZero Arena', 'city': 'Sinsheim', 'country': 'Germany', 'capacity': 30150},
                {'name': 'Holstein-Stadion', 'city': 'Kiel', 'country': 'Germany', 'capacity': 15034},
                {'name': 'Red Bull Arena', 'city': 'Leipzig', 'country': 'Germany', 'capacity': 47069},
                {'name': 'Mewa Arena', 'city': 'Mainz', 'country': 'Germany', 'capacity': 34000},
                {'name': 'Millerntor-Stadion', 'city': 'Hamburg', 'country': 'Germany', 'capacity': 29546},
                {'name': 'MHPArena', 'city': 'Stuttgart', 'country': 'Germany', 'capacity': 60449},
                {'name': 'Stadion An der Alten Försterei', 'city': 'Berlin', 'country': 'Germany', 'capacity': 22012},
                {'name': 'Vonovia Ruhrstadion', 'city': 'Bochum', 'country': 'Germany', 'capacity': 27599},
                {'name': 'Weserstadion', 'city': 'Bremen', 'country': 'Germany', 'capacity': 42100},
                {'name': 'Volkswagen Arena', 'city': 'Wolfsburg', 'country': 'Germany', 'capacity': 28917},
            ],
            'L1': [
                {'name': 'Stade Raymond Kopa', 'city': 'Angers', 'country': 'France', 'capacity': 18752},
                {'name': 'Stade de l\'Abbé-Deschamps', 'city': 'Auxerre', 'country': 'France', 'capacity': 18541},
                {'name': 'Stade Francis-Le Blé', 'city': 'Brest', 'country': 'France', 'capacity': 15931},
                {'name': 'Stade Océane', 'city': 'Le Havre', 'country': 'France', 'capacity': 25178},
                {'name': 'Stade Bollaert-Delelis', 'city': 'Lens', 'country': 'France', 'capacity': 38223},
                {'name': 'Stade Pierre-Mauroy', 'city': 'Lille', 'country': 'France', 'capacity': 50186},
                {'name': 'Groupama Stadium', 'city': 'Lyon', 'country': 'France', 'capacity': 59186},
                {'name': 'Stade Vélodrome', 'city': 'Marseille', 'country': 'France', 'capacity': 67394},
                {'name': 'Stade Louis II', 'city': 'Monaco', 'country': 'Monaco', 'capacity': 18523},
                {'name': 'Stade de la Mosson', 'city': 'Montpellier', 'country': 'France', 'capacity': 32900},
                {'name': 'Stade de la Beaujoire', 'city': 'Nantes', 'country': 'France', 'capacity': 37473},
                {'name': 'Allianz Riviera', 'city': 'Nice', 'country': 'France', 'capacity': 36178},
                {'name': 'Parc des Princes', 'city': 'Paris', 'country': 'France', 'capacity': 47929},
                {'name': 'Stade Auguste-Delaune', 'city': 'Reims', 'country': 'France', 'capacity': 21029},
                {'name': 'Roazhon Park', 'city': 'Rennes', 'country': 'France', 'capacity': 29778},
                {'name': 'Stade Geoffroy-Guichard', 'city': 'Saint-Étienne', 'country': 'France', 'capacity': 42000},
                {'name': 'Stade de la Meinau', 'city': 'Strasbourg', 'country': 'France', 'capacity': 29230},
                {'name': 'Stadium de Toulouse', 'city': 'Toulouse', 'country': 'France', 'capacity': 33150},
            ],
        }
        return venues.get(league_code, [])
