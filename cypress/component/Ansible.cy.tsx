import Ansible from '@patternfly/react-component-groups/dist/dynamic/Ansible';

describe('Ansible', () => {
  it('renders supported Ansible', () => {
    cy.mount(<Ansible />);
    cy.get('[data-ouia-component-id="Ansible-icon"]')
      .should('have.attr', 'title', 'Ansible supported')
      .find('svg')
      .should('exist');
  });
  it('renders unsupported Ansible', () => {
    cy.mount(<Ansible isSupported={false} />);
    cy.get('[data-ouia-component-id="Ansible-icon"]')
      .should('have.attr', 'title', 'Ansible is not supported')
      .find('svg')
      .should('exist');
  });
});
