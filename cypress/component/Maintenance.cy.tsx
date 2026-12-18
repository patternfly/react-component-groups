import Maintenance from '@patternfly/react-component-groups/dist/dynamic/Maintenance';

describe('Maintenance', () => {
  it('renders Maintenance', () => {
    cy.mount(<Maintenance />);
    cy.get('[data-ouia-component-id="Maintenance"]').should('exist');
    cy.get('[data-ouia-component-id="Maintenance"]').contains('Maintenance in progress');
    cy.get('[data-ouia-component-id="Maintenance-body"]').contains(
      'We are currently undergoing scheduled maintenance. Thank you for understanding.'
    );
  });
});
