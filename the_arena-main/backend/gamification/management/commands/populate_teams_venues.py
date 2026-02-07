from django.core.management.base import BaseCommand
from django.db import transaction
from collections import defaultdict
from gamification.models import Game, Team, Venue
from communities.models import League


class Command(BaseCommand):
    help = 'Populate Team and Venue tables from existing Game records'

    def add_arguments(self, parser):
        parser.add_argument(
            '--dry-run',
            action='store_true',
            help='Run without making any database changes',
        )

    def handle(self, *args, **options):
        """
        Extract unique teams and venues from Game records and populate
        Team and Venue tables with proper league associations.
        """
        dry_run = options['dry_run']
        
        if dry_run:
            self.stdout.write(
                self.style.WARNING('Running in DRY RUN mode - no changes will be saved')
            )
        
        self.stdout.write('Starting data population from existing Game records...\n')
        
        # Step 1: Extract unique teams and venues grouped by league
        self.stdout.write('Step 1: Extracting unique teams and venues from Game records...')
        teams_by_league, venues_by_league, venue_team_associations = self._extract_data()
        
        # Step 2: Populate Team table
        self.stdout.write('\nStep 2: Populating Team table...')
        team_objects = self._populate_teams(teams_by_league, dry_run)
        
        # Step 3: Populate Venue table
        self.stdout.write('\nStep 3: Populating Venue table...')
        venue_objects = self._populate_venues(venues_by_league, dry_run)
        
        # Step 4: Associate venues with teams based on historical home game data
        self.stdout.write('\nStep 4: Associating venues with teams...')
        self._associate_venues_with_teams(
            venue_team_associations,
            team_objects,
            venue_objects,
            dry_run
        )
        
        # Summary
        self.stdout.write(
            self.style.SUCCESS(
                f'\n{"[DRY RUN] " if dry_run else ""}Data population completed successfully!'
            )
        )

    def _extract_data(self):
        """
        Extract unique teams and venues from Game records, grouped by league.
        Also track which venues are used as home venues by which teams.
        
        Returns:
            tuple: (teams_by_league, venues_by_league, venue_team_associations)
        """
        teams_by_league = defaultdict(set)
        venues_by_league = defaultdict(set)
        # Track venue -> team associations: {(venue_name, league_id): {team_names}}
        venue_team_associations = defaultdict(set)
        
        games = Game.objects.select_related('league').all()
        total_games = games.count()
        
        self.stdout.write(f'Processing {total_games} game records...')
        
        for game in games:
            league = game.league
            
            # Extract teams
            if game.home_team:
                teams_by_league[league].add(game.home_team)
            if game.away_team:
                teams_by_league[league].add(game.away_team)
            
            # Extract venues
            if game.venue:
                venues_by_league[league].add(game.venue)
                
                # Associate venue with home team (venue is typically home team's stadium)
                if game.home_team:
                    venue_key = (game.venue, league.id)
                    venue_team_associations[venue_key].add(game.home_team)
        
        # Log extraction results
        total_teams = sum(len(teams) for teams in teams_by_league.values())
        total_venues = sum(len(venues) for venues in venues_by_league.values())
        
        self.stdout.write(
            self.style.SUCCESS(
                f'Extracted {total_teams} unique teams and {total_venues} unique venues'
            )
        )
        
        for league, teams in teams_by_league.items():
            self.stdout.write(f'  {league.code}: {len(teams)} teams, {len(venues_by_league[league])} venues')
        
        return teams_by_league, venues_by_league, venue_team_associations

    def _populate_teams(self, teams_by_league, dry_run):
        """
        Populate Team table with extracted team data.
        
        Args:
            teams_by_league: Dictionary mapping League objects to sets of team names
            dry_run: Boolean indicating if this is a dry run
            
        Returns:
            dict: Mapping of (team_name, league_id) to Team objects
        """
        team_objects = {}
        created_count = 0
        existing_count = 0
        
        with transaction.atomic():
            for league, team_names in teams_by_league.items():
                for team_name in sorted(team_names):
                    # Always try to get or create to populate team_objects dict
                    team, created = Team.objects.get_or_create(
                        name=team_name,
                        defaults={'league': league}
                    )
                    
                    team_objects[(team_name, league.id)] = team
                    
                    if created:
                        created_count += 1
                        if dry_run:
                            self.stdout.write(
                                self.style.SUCCESS(f'  [WOULD CREATE] {team_name} ({league.code})')
                            )
                        else:
                            self.stdout.write(
                                self.style.SUCCESS(f'  Created: {team_name} ({league.code})')
                            )
                    else:
                        existing_count += 1
                        if dry_run:
                            self.stdout.write(f'  [EXISTS] {team_name} ({league.code})')
                        else:
                            self.stdout.write(
                                self.style.WARNING(f'  Already exists: {team_name} ({league.code})')
                            )
            
            if dry_run:
                transaction.set_rollback(True)
        
        self.stdout.write(
            self.style.SUCCESS(
                f'Teams: {created_count} {"would be " if dry_run else ""}created, '
                f'{existing_count} already exist'
            )
        )
        
        return team_objects

    def _populate_venues(self, venues_by_league, dry_run):
        """
        Populate Venue table with extracted venue data.
        
        Args:
            venues_by_league: Dictionary mapping League objects to sets of venue names
            dry_run: Boolean indicating if this is a dry run
            
        Returns:
            dict: Mapping of (venue_name, league_id) to Venue objects
        """
        venue_objects = {}
        created_count = 0
        existing_count = 0
        
        with transaction.atomic():
            for league, venue_names in venues_by_league.items():
                for venue_name in sorted(venue_names):
                    # Always try to get or create to populate venue_objects dict
                    venue, created = Venue.objects.get_or_create(
                        name=venue_name,
                        league=league,
                        defaults={
                            'city': '',  # Will be populated later if needed
                            'country': '',  # Will be populated later if needed
                        }
                    )
                    
                    venue_objects[(venue_name, league.id)] = venue
                    
                    if created:
                        created_count += 1
                        if dry_run:
                            self.stdout.write(
                                self.style.SUCCESS(f'  [WOULD CREATE] {venue_name} ({league.code})')
                            )
                        else:
                            self.stdout.write(
                                self.style.SUCCESS(f'  Created: {venue_name} ({league.code})')
                            )
                    else:
                        existing_count += 1
                        if dry_run:
                            self.stdout.write(f'  [EXISTS] {venue_name} ({league.code})')
                        else:
                            self.stdout.write(
                                self.style.WARNING(f'  Already exists: {venue_name} ({league.code})')
                            )
            
            if dry_run:
                transaction.set_rollback(True)
        
        self.stdout.write(
            self.style.SUCCESS(
                f'Venues: {created_count} {"would be " if dry_run else ""}created, '
                f'{existing_count} already exist'
            )
        )
        
        return venue_objects

    def _associate_venues_with_teams(self, venue_team_associations, team_objects, venue_objects, dry_run):
        """
        Associate venues with teams based on historical home game data.
        A venue is associated with the team that most frequently plays home games there.
        
        Args:
            venue_team_associations: Dict mapping (venue_name, league_id) to set of team names
            team_objects: Dict mapping (team_name, league_id) to Team objects
            venue_objects: Dict mapping (venue_name, league_id) to Venue objects
            dry_run: Boolean indicating if this is a dry run
        """
        associated_count = 0
        skipped_count = 0
        
        with transaction.atomic():
            for (venue_name, league_id), team_names in venue_team_associations.items():
                venue_key = (venue_name, league_id)
                
                if venue_key not in venue_objects:
                    # Venue doesn't exist (shouldn't happen, but handle gracefully)
                    skipped_count += 1
                    continue
                
                # Find the team that most frequently uses this venue as home
                # In most cases, there will be only one team
                if len(team_names) == 1:
                    home_team_name = list(team_names)[0]
                else:
                    # If multiple teams use the venue, count occurrences
                    team_counts = defaultdict(int)
                    games = Game.objects.filter(
                        venue=venue_name,
                        league_id=league_id
                    )
                    
                    for game in games:
                        if game.home_team in team_names:
                            team_counts[game.home_team] += 1
                    
                    # Get team with most home games at this venue
                    if team_counts:
                        home_team_name = max(team_counts.items(), key=lambda x: x[1])[0]
                    else:
                        # No clear home team, skip association
                        skipped_count += 1
                        continue
                
                team_key = (home_team_name, league_id)
                
                if team_key not in team_objects:
                    # Team doesn't exist (shouldn't happen, but handle gracefully)
                    skipped_count += 1
                    continue
                
                if dry_run:
                    self.stdout.write(
                        f'  [WOULD ASSOCIATE] {venue_name} -> {home_team_name}'
                    )
                    associated_count += 1
                else:
                    venue = venue_objects[venue_key]
                    team = team_objects[team_key]
                    
                    # Check if team already has this venue set
                    if team.home_venue != venue:
                        team.home_venue = venue
                        team.save()
                        
                        self.stdout.write(
                            self.style.SUCCESS(
                                f'  Associated: {venue_name} -> {home_team_name}'
                            )
                        )
                        associated_count += 1
                    else:
                        self.stdout.write(
                            self.style.WARNING(
                                f'  Already associated: {venue_name} -> {home_team_name}'
                            )
                        )
            
            if dry_run:
                transaction.set_rollback(True)
        
        self.stdout.write(
            self.style.SUCCESS(
                f'Associations: {associated_count} {"would be " if dry_run else ""}created, '
                f'{skipped_count} skipped'
            )
        )
