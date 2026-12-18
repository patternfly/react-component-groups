import { Button } from '@patternfly/react-core';
import UnauthorizedAccess from '../../packages/module/dist/dynamic/UnauthorizedAccess';

describe('UnauthorizedAccess', () => {
  it('renders basic UnauthorizedAccess', () => {
    cy.mount(<UnauthorizedAccess bodyText="Test text" serviceName="Test bundle" />);
    cy.get('[data-ouia-component-id="UnauthorizedAccess"]').contains('You do not have access to Test bundle');
    cy.get('[data-ouia-component-id="UnauthorizedAccess-body"]').contains('Test text');
  });

  it('renders UnauthorizedAccess with custom action buttons', () => {
    const onClickSpy = cy.spy().as('onClickSpy');
    const primaryAction = (
      <Button key="1" onClick={onClickSpy} ouiaId="test-button">
        Custom primary action
      </Button>
    );
    cy.mount(
      <UnauthorizedAccess
        primaryAction={primaryAction}
        bodyText="Test text"
        serviceName="Demo bundle"
        prevPageButtonText="Go to previous page"
      />
    );
    cy.get('[data-ouia-component-id="test-button"]')
      .should('exist')
      .and('have.text', 'Custom primary action')
      .click();
    cy.get('@onClickSpy').should('have.been.called');
  });
});
