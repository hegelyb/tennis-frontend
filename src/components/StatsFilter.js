import React from 'react';
import { Box, TextField, MenuItem, Button } from '@mui/material';

function StatsFilter({ filters, onChange, onReset, locations = [], courts = [] }) {
  return (
    <Box className="filters" sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
      <TextField
        label="From"
        type="date"
        name="from"
        value={filters.from}
        onChange={onChange}
        slotProps={{ inputLabel: { shrink: true } }}
        size="small"
        sx={{ minWidth: 140 }}
      />
      <TextField
        label="To"
        type="date"
        name="to"
        value={filters.to}
        onChange={onChange}
        slotProps={{ inputLabel: { shrink: true } }}
        size="small"
        sx={{ minWidth: 140 }}
      />
      <TextField select label="Location" name="location" value={filters.location} onChange={onChange} size="small" sx={{ minWidth: 140 }}>
        <MenuItem value="">All</MenuItem>
        {locations.map((loc) => (
          <MenuItem key={loc} value={loc}>{loc}</MenuItem>
        ))}
      </TextField>
      <TextField select label="Court type" name="court" value={filters.court} onChange={onChange} size="small" sx={{ minWidth: 140 }}>
        <MenuItem value="">All</MenuItem>
        {courts.map((court) => (
          <MenuItem key={court} value={court}>{court}</MenuItem>
        ))}
      </TextField>
      {onReset && (
        <Button variant="outlined" onClick={onReset}>
          Reset
        </Button>
      )}
    </Box>
  );
}

export default StatsFilter;
