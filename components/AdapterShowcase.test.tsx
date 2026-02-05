 // Tests for AdapterShowcase component
 
 import { describe, it, expect } from 'vitest';
 import { render } from '@testing-library/react';
 import { AdapterShowcase } from './AdapterShowcase';
 import { createLancerAdapter } from '../adapters/lancer';
 import { createFantasyDungeonAdapter } from '../adapters/fantasy-dungeon';
 import { createSciFiStationAdapter } from '../adapters/scifi-station';
 
 describe('AdapterShowcase', () => {
   const adapters = [
     { name: 'Lancer', adapter: createLancerAdapter() },
     { name: 'Fantasy', adapter: createFantasyDungeonAdapter() },
     { name: 'Sci-Fi', adapter: createSciFiStationAdapter() },
   ];
   
   it('renders the showcase header', () => {
     const { getByText } = render(<AdapterShowcase adapters={adapters} />);
     expect(getByText('Campaign Editor Adapters')).toBeInTheDocument();
   });
   
   it('renders tabs for each adapter', () => {
     const { getByRole } = render(<AdapterShowcase adapters={adapters} />);
     // Check for adapter labels (Campaign, Adventure, Operation)
     expect(getByRole('tab', { name: /Campaign/i })).toBeInTheDocument();
     expect(getByRole('tab', { name: /Adventure/i })).toBeInTheDocument();
     expect(getByRole('tab', { name: /Operation/i })).toBeInTheDocument();
   });
   
   it('displays terrain types for the selected adapter', () => {
     const { getByText } = render(<AdapterShowcase adapters={adapters} />);
     // First adapter (Lancer) should show its terrain types
     expect(getByText('Hard Cover')).toBeInTheDocument();
     expect(getByText('Soft Cover')).toBeInTheDocument();
   });
   
   it('shows procedural templates section', () => {
     const { getByText } = render(<AdapterShowcase adapters={adapters} />);
     expect(getByText('Procedural Templates')).toBeInTheDocument();
   });
   
   it('displays grid defaults', () => {
     const { getByText } = render(<AdapterShowcase adapters={adapters} />);
     expect(getByText('Grid Defaults')).toBeInTheDocument();
     expect(getByText('Width:')).toBeInTheDocument();
     expect(getByText('Height:')).toBeInTheDocument();
   });
   
   it('shows terminology labels', () => {
     const { getByText } = render(<AdapterShowcase adapters={adapters} />);
     expect(getByText('Terminology & Theme')).toBeInTheDocument();
   });
 });