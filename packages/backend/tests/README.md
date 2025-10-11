# Backend Tests

This directory contains all test files for the Julie AI Assistant backend.

## Structure

```
tests/
├── __init__.py
├── README.md
└── composio/
    └── test_integration.py
```

## Running Tests

Run all tests:
```bash
pytest
```

Run specific test file:
```bash
pytest tests/composio/test_integration.py
```

Run with coverage:
```bash
pytest --cov=app tests/
```

## Test Categories

### Composio Tests
Integration tests for Composio service connections and functionality.

## Adding New Tests

1. Create a new directory for the test category if needed
2. Add test files with the prefix `test_`
3. Use descriptive test function names: `test_<feature>_<scenario>()`
4. Include docstrings explaining what the test validates

## Best Practices

- Keep tests isolated and independent
- Use fixtures for common setup
- Mock external API calls
- Test both success and failure scenarios
- Keep test data separate from test logic
