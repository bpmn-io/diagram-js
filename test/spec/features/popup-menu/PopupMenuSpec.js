import { expect } from 'chai';
import {
  restore,
  spy
} from 'sinon';

import { act, waitFor } from '@testing-library/preact';

import {
  bootstrapDiagram,
  getDiagramJS,
  inject
} from 'test/TestHelper';

import testImage from './resources/a.png';

/**
 * values extracted from a camunda-modeler instance performing a search in the create element menu.
 * Adjustments:
 *   Keywords that were in metadata were added to the search properties
 *   DocumentRef and icons were removed
 *
 * Latest extraction: v5.35.0
 */
import exampleEntries from './PopupMenu.example-entries.json';

import {
  assign,
  isFunction,
  map
} from 'min-dash';

import {
  query as domQuery,
  queryAll as domQueryAll,
  classes as domClasses
} from 'min-dom';

import { createEvent as globalEvent } from '../../../util/MockEvents.js';

import popupMenuModule from 'lib/features/popup-menu';
import modelingModule from 'lib/features/modeling';

import { html, options } from 'lib/ui';

const entrySet = (entries) => {

  return entries.reduce((keyedEntries, entry) => {

    expect(entry).to.have.property('id');
    expect(keyedEntries).not.to.have.property(entry.id);

    keyedEntries[entry.id] = entry;

    return keyedEntries;
  }, {});

};


describe('features/popup-menu', function() {

  beforeEach(bootstrapDiagram({
    modules: [
      popupMenuModule,
      modelingModule
    ]
  }));

  var menuProvider = new Provider(
    {
      'entry2': { label: 'foo' },
      'entry3': { label: 'bar' }
    },
    {
      'entry1': { label: 'foo' }
    }
  );

  var betterMenuProvider = new Provider(
    { entryB: { label: 'B' } },
    { entryA: { label: 'A' } }
  );

  describe('bootstrap', function() {

    it('should expose <popupMenu> service', inject(function(popupMenu) {
      expect(popupMenu).to.exist;
      expect(popupMenu.open).to.exist;
    }));

  });


  describe('#registerProvider', function() {

    it('should add provider', inject(function(popupMenu) {

      // given
      var entriesSpy = spy(function() {
        return {};
      });

      var provider = new Provider(entriesSpy);

      // when
      popupMenu.registerProvider('provider', provider);
      popupMenu.open({}, 'provider', {});

      // then
      expect(entriesSpy).to.be.calledOnce;
    }));


    it('should add two providers', inject(function(popupMenu) {

      // given
      var entriesSpy = spy(function() {
        return {};
      });

      var provider1 = new Provider(entriesSpy),
          provider2 = new Provider(entriesSpy);

      // when
      popupMenu.registerProvider('provider1', provider1);
      popupMenu.registerProvider('provider2', provider2);

      popupMenu.open({}, 'provider1', {});
      popupMenu.open({}, 'provider2', {});

      // then
      expect(entriesSpy).to.be.calledTwice;
    }));


    it('should add multiple providers for the same id', inject(function(popupMenu) {

      // given
      var entriesSpy = spy(function() {
        return {};
      });

      var provider1 = new Provider(entriesSpy),
          provider2 = new Provider(entriesSpy);

      // when
      popupMenu.registerProvider('provider', provider1);
      popupMenu.registerProvider('provider', provider2);

      popupMenu.open({}, 'provider', {});

      // then
      expect(entriesSpy).to.be.calledTwice;
    }));


    describe('ordering', function() {

      function updater() {
        return function() {
          return {};
        };
      }

      var plainProvider = new Provider({ entryA: { action: function() {} } }),
          updatingProvider = new Provider(updater);


      it('should call providers by registration order per default', inject(function(popupMenu) {

        // given
        popupMenu.registerProvider('menu', plainProvider);
        popupMenu.registerProvider('menu', updatingProvider);

        // when
        var isEmpty = popupMenu.isEmpty({}, 'menu');

        // then
        expect(isEmpty).to.be.true;
      }));


      it('should call providers by priority', inject(function(popupMenu) {

        // given
        popupMenu.registerProvider('menu', plainProvider);
        popupMenu.registerProvider('menu', 1200, updatingProvider);

        // when
        var isEmpty = popupMenu.isEmpty({}, 'menu');

        // then
        expect(isEmpty).to.be.false;
      }));

    });

  });


  describe('#isEmpty', function() {

    it('should return true if empty', inject(function(popupMenu) {

      // when
      popupMenu.registerProvider('empty-menu', new Provider({}, {}));

      // then
      expect(popupMenu.isEmpty({}, 'empty-menu')).to.be.true;
    }));


    it('should return true if there are no providers', inject(function(popupMenu) {

      // then
      expect(popupMenu.isEmpty({}, 'empty-menu')).to.be.true;
    }));


    it('should return false if entries', inject(function(popupMenu) {

      // when
      popupMenu.registerProvider('entry-menu', new Provider({ singleEntry: {} }));

      // then
      expect(popupMenu.isEmpty({}, 'entry-menu')).to.be.false;
    }));


    it('should return false if there are only header entries', inject(function(popupMenu) {

      // when
      popupMenu.registerProvider('header-entry-menu', new Provider({}, { singleEntry: {} }));

      // then
      expect(popupMenu.isEmpty({}, 'header-entry-menu')).to.be.false;
    }));


    it('should throw error when provider id is missing', inject(
      function(popupMenu) {

        // then
        expect(function() {
          popupMenu.isEmpty({});
        }).to.throw('provider ID is missing');
      }
    ));


    it('should throw error when target is missing', inject(
      function(popupMenu) {

        // then
        expect(function() {
          popupMenu.isEmpty();
        }).to.throw('target is missing');
      }
    ));

  });


  describe('#open', function() {

    beforeEach(inject(function(popupMenu) {
      popupMenu.registerProvider('menu', menuProvider);
    }));


    it('should open', inject(async function(popupMenu, eventBus) {

      // given
      var openSpy = spy();
      var openedSpy = spy();

      eventBus.on('popupMenu.open', openSpy);
      eventBus.on('popupMenu.opened', openedSpy);

      // when
      await act(() => {
        popupMenu.open({}, 'menu', { x: 100, y: 100 });
      });

      // then
      expect(popupMenu._current).to.exist;

      expect(openSpy).to.have.been.calledOnce;
      expect(openedSpy).to.have.been.calledOnce;
    }));


    it('should NOT open if blocked', inject(function(popupMenu, eventBus) {

      // given
      eventBus.on('popupMenu.open.allowed', function() {
        return false;
      });

      // when
      popupMenu.open({}, 'menu', { x: 100, y: 100 });

      // then
      expect(popupMenu._current).not.to.exist;
    }));


    it('should scaffold basic structure', inject(function(popupMenu, canvas) {

      // when
      popupMenu.open({}, 'menu', { x: 100, y: 100 });

      var container = getPopupContainer();

      // then
      expect(domClasses(container).has('djs-popup-parent')).to.be.true;
      expect(queryPopupAll('.djs-popup')).to.have.length(1);

      expect(domClasses(queryPopup('.djs-popup')).has('menu')).to.be.true;
    }));


    it('should attach to diagram container', inject(function(popupMenu, canvas) {

      // when
      popupMenu.open({}, 'menu', { x: 100, y: 100 });

      var container = getPopupContainer();

      // then
      expect(container.parentNode).to.equal(canvas.getContainer());
    }));


    it('should be visible even if no `position.cursor` was passed', inject(function(popupMenu) {

      // when
      popupMenu.open({}, 'menu', { x: 100, y: 100 });

      var container = getPopupContainer();

      // then
      expect(getComputedStyle(container).visibility).not.to.eql('hidden');
    }));


    it('should add entries to menu', inject(function(popupMenu) {

      // when
      popupMenu.open({}, 'menu', { x: 100, y: 100 });

      // then
      var domEntry = queryEntry('entry1');

      expect(domEntry.textContent).to.eql('foo');
    }));


    it('should render nested navigate entries from provider', inject(async function(popupMenu, eventBus) {

      // given
      popupMenu.registerProvider('navigate-menu', {
        getPopupMenuEntries: function() {
          return {
            github: {
              label: 'GitHub Connector',
              entries: {
                'create-issue': { label: 'Create Issue', action: function() {} },
                'list-issues': { label: 'List Issues', action: function() {} }
              }
            }
          };
        }
      });

      // when
      await act(() => {
        popupMenu.open({}, 'navigate-menu', { x: 100, y: 100 });
      });

      // then
      expect(queryEntry('github')).to.exist;
    }));


    it('should navigate into nested entries on click', inject(async function(popupMenu, eventBus) {

      // given
      popupMenu.registerProvider('navigate-menu', {
        getPopupMenuEntries: function() {
          return {
            github: {
              label: 'GitHub Connector',
              entries: {
                'create-issue': { label: 'Create Issue', action: function() {} },
                'list-issues': { label: 'List Issues', action: function() {} }
              }
            }
          };
        }
      });

      await act(() => {
        popupMenu.open({}, 'navigate-menu', { x: 100, y: 100 });
      });

      // when
      await act(() => {
        queryEntry('github').dispatchEvent(new MouseEvent('click', {
          bubbles: true,
          cancelable: true,
          clientX: 0,
          clientY: 0
        }));
      });

      // then
      const labels = await queryEntryLabels();
      expect(labels).to.eql([ 'Create Issue', 'List Issues' ]);
    }));


    it('should add action-id to entry', inject(function(popupMenu) {

      // when
      popupMenu.registerProvider('item-menu', {
        getEntries: function() {
          return [
            { id: 'save', label: 'SAVE' },
            { id: 'load', label: 'LOAD' },
            { id: 'undo', label: 'UNDO' }
          ];
        },
        getHeaderEntries: function() {}
      });

      popupMenu.open({}, 'item-menu', { x: 100, y: 100 });

      // then
      var group = getGroup('default');
      var entry1 = group.childNodes[0];
      var entry2 = group.childNodes[1];
      var entry3 = group.childNodes[2];

      expect(entry1.getAttribute('data-id')).to.eql('save');
      expect(entry2.getAttribute('data-id')).to.eql('load');
      expect(entry3.getAttribute('data-id')).to.eql('undo');
    }));


    it('should add `data-popup` to popup menu container', inject(function(popupMenu) {

      // when
      popupMenu.open({}, 'menu', { x: 100, y: 100 });

      // then
      var container = getPopupContainer(popupMenu);

      expect(container.dataset).to.have.property('popup', 'menu');
    }));


    it('should throw error when no provider', inject(function(popupMenu) {

      // when not registering a provider

      // then
      expect(function() {
        popupMenu.open({}, 'foo', { x: 100, y: 100 });
      }).to.throw('provider for <foo> not found');

    }));


    it('should throw error when element is missing', inject(function(popupMenu) {

      popupMenu.registerProvider('menu', menuProvider);

      expect(function() {
        popupMenu.open();
      }).to.throw('target is missing');

    }));


    describe('grouping', function() {

      it('should group entries', inject(function(popupMenu) {

        // given
        popupMenu.registerProvider('group-menu', {
          getEntries: function() {
            return [
              { id: 'save', label: 'SAVE', group: 'file' },
              { id: 'load', label: 'LOAD', group: 'file' },
              { id: 'undo', label: 'UNDO', group: 'command' },
              { id: 'redo', label: 'REDO', group: 'command' },
              { id: 'clear', label: 'CLEAR' }
            ];
          }
        });

        // when
        popupMenu.open({}, 'group-menu', { x: 100, y: 100 });

        // then
        var parent = queryPopup('.djs-popup-results'),
            group1 = parent.childNodes[0],
            group2 = parent.childNodes[1],
            group3 = parent.childNodes[2];

        expect(group1.dataset).to.have.property('group', 'file');
        expect(group2.dataset).to.have.property('group', 'command');
        expect(group3.dataset).to.have.property('group', 'default');

        expect(group1.childNodes).to.have.lengthOf(2);
        expect(group2.childNodes).to.have.lengthOf(2);
        expect(group3.childNodes).to.have.lengthOf(1);
      }));


      it('should use group <default> if not provided', inject(function(popupMenu) {

        // given
        popupMenu.registerProvider('group-menu', {
          getEntries: function() {
            return [
              { id: 'save', label: 'SAVE' },
              { id: 'load', label: 'LOAD' },
              { id: 'undo', label: 'UNDO' },
              { id: 'redo', label: 'REDO' },
              { id: 'clear', label: 'CLEAR' }
            ];
          }
        });

        // when
        popupMenu.open({}, 'group-menu', { x: 100, y: 100 });

        // then
        var parent = queryPopup('.djs-popup-results'),
            group1 = parent.childNodes[0];

        expect(parent.children).to.have.lengthOf(1);
        expect(group1.dataset).to.have.property('group', 'default');
        expect(group1.children).to.have.lengthOf(5);
      }));


      it('should NOT allow XSS via group', inject(function(popupMenu) {

        // given
        popupMenu.registerProvider('group-menu', {
          getEntries: function() {
            return [
              { id: 'save', label: 'SAVE', group: '"><marquee />' }
            ];
          }
        });

        // when
        popupMenu.open({}, 'group-menu', { x: 100, y: 100 });

        // then
        var injected = queryPopup('marquee');

        expect(injected).not.to.exist;
      }));


      it('should display group name if provided', inject(function(popupMenu) {

        // given
        popupMenu.registerProvider('group-menu', {
          getEntries: function() {
            return [
              { id: 'save', group: { name: 'file' , id: 'file' } },
              { id: 'load', group: { name: 'file' , id: 'file' } },
              { id: 'undo', group: { name: 'command' , id: 'command' } },
              { id: 'redo', group: { name: 'command' , id: 'command' } },
            ];
          } });

        // when
        popupMenu.open({}, 'group-menu', { x: 100, y: 100 });

        const entryHeaders = queryPopupAll('.entry-header');

        // then
        expect(entryHeaders).to.have.lengthOf(2);
        expect(entryHeaders[0].textContent).to.eql('file');
        expect(entryHeaders[1].textContent).to.eql('command');
      }));


      it('should support legacy groups (type = string)', inject(function(popupMenu) {

        // given
        popupMenu.registerProvider('group-menu', {
          getEntries: function() {
            return [
              { id: 'save', group: 'file' },
              { id: 'load', group: 'file' }
            ];
          } });

        // when
        popupMenu.open({}, 'group-menu', { x: 100, y: 100 });

        const entryHeaders = queryPopup('[data-group="file"]');

        // then
        expect(entryHeaders).to.exist;
        expect(entryHeaders.children).to.have.lengthOf(2);
      }));

    });


    describe('multiple providers', function() {

      beforeEach(inject(function(popupMenu) {
        popupMenu.registerProvider('better-menu', betterMenuProvider);
      }));


      it('should open first menu', inject(function(popupMenu, eventBus) {

        // given
        var openSpy = spy();

        eventBus.on('popupMenu.open', openSpy);

        // when
        popupMenu.open({}, 'menu', { x: 100, y: 100 });

        // then

        expect(popupMenu._current).to.exist;
        expect(popupMenu._current.headerEntries).to.have.keys('entry1');
        expect(popupMenu._current.entries).to.have.keys('entry2', 'entry3');
      }));


      it('should open second menu', inject(function(popupMenu, eventBus) {

        // given
        var openSpy = spy();

        eventBus.on('popupMenu.open', openSpy);

        // when
        popupMenu.open({}, 'better-menu', { x: 100, y: 100 });

        // then
        expect(popupMenu._current).to.exist;
        expect(popupMenu._current.entries).to.have.keys('entryB');
        expect(popupMenu._current.headerEntries).to.have.keys('entryA');
      }));

    });

  });


  describe('#refresh', function() {

    it('should refresh', inject(function(eventBus, popupMenu) {

      // given
      var refreshSpy = spy();

      eventBus.on('popupMenu.refresh', refreshSpy);

      var dynamicMenuProvider = {
        getPopupMenuEntries: function() {
          return {
            foo: { label: 'Foo' },
            bar: { label: 'Bar' }
          };
        },
        getHeaderEntries: function() {
          return {
            foo: { id: 'foo', label: 'Foo' },
            bar: { id: 'bar', label: 'Bar' }
          };
        }
      };

      popupMenu.registerProvider('menu', dynamicMenuProvider);

      popupMenu.open({}, 'menu', { x: 100, y: 100 });

      expect(popupMenu._current).to.exist;
      expect(popupMenu._current.entries).to.have.keys('foo', 'bar');
      expect(popupMenu._current.entries).not.to.have.keys('baz');
      expect(popupMenu._current.headerEntries).to.have.keys('foo', 'bar');
      expect(popupMenu._current.headerEntries).not.to.have.keys('baz');

      // when
      dynamicMenuProvider.getPopupMenuEntries = function() {
        return {
          foo: { label: 'Foo' },
          bar: { label: 'Bar' },
          baz: { label: 'Baz' }
        };
      };

      dynamicMenuProvider.getHeaderEntries = function() {
        return {
          foo: { id: 'foo', label: 'Foo' },
          bar: { id: 'bar', label: 'Bar' },
          baz: { id: 'baz', label: 'Baz' }
        };
      };

      popupMenu.refresh();

      // then
      expect(refreshSpy).to.have.been.calledOnce;

      expect(popupMenu._current).to.exist;
      expect(popupMenu._current.entries).to.have.keys('foo', 'bar', 'baz');
      expect(popupMenu._current.headerEntries).to.have.keys('foo', 'bar', 'baz');
    }));


    it('should not refresh', inject(function(eventBus, popupMenu) {

      // given
      var refreshSpy = spy();

      eventBus.on('popupMenu.refresh', refreshSpy);

      // when
      popupMenu.refresh();

      // then
      expect(refreshSpy).not.to.have.been.called;
    }));

  });


  describe('#close', function() {

    beforeEach(inject(async function(eventBus, popupMenu) {

      // given
      var openedSpy = spy();

      eventBus.on('popupMenu.opened', openedSpy);

      popupMenu.registerProvider('menu', menuProvider);

      await act(() => {
        popupMenu.open({}, 'menu', { x: 100, y: 100 });
      });

      // assume
      expect(openedSpy).to.have.been.calledOnce;
    }));


    it('should close', inject(async function(popupMenu, eventBus) {

      // given
      var closeSpy = spy();
      var closedSpy = spy();

      eventBus.on('popupMenu.close', closeSpy);
      eventBus.on('popupMenu.closed', closedSpy);

      // when
      await act(() => {
        popupMenu.close();
      });

      expect(closedSpy).to.have.been.calledOnce;

      // then
      var open = popupMenu.isOpen();

      expect(open).to.be.false;
      expect(closeSpy).to.have.been.calledOnce;
      expect(closedSpy).to.have.been.calledOnce;
    }));


    it('should remove container', inject(function(popupMenu, eventBus) {

      // given
      var closeSpy = spy();
      var container = getPopupContainer();

      eventBus.on('popupMenu.close', closeSpy);

      // assume
      expect(container.parentNode).to.exist;

      // when
      popupMenu.close();

      // then
      expect(popupMenu.isOpen()).to.be.false;

      expect(closeSpy).to.have.been.calledOnce;
      expect(container.parentNode).not.to.exist;
    }));


    it('should not fail if already closed', inject(function(popupMenu) {

      // when
      popupMenu.close();

      // then
      expect(function() {
        popupMenu.close();
      }).not.to.throw();
    }));


    it('should refocus canvas on close', inject(function(canvas, popupMenu) {

      // given
      spy(canvas, 'restoreFocus');

      // when
      popupMenu.close();

      // then
      expect(canvas.restoreFocus).to.have.been.calledOnce;

    }));

  });


  describe('#isOpen', function() {

    it('should not be open initially', inject(function(popupMenu) {

      // when
      popupMenu.registerProvider('menu', menuProvider);

      // then
      expect(popupMenu.isOpen()).to.be.false;
    }));


    it('should be open after opening', inject(function(popupMenu) {

      // when
      popupMenu.registerProvider('menu', menuProvider);
      popupMenu.open({}, 'menu', { x: 100, y: 100 });

      // then
      expect(popupMenu.isOpen()).to.be.true;
    }));


    it('should be closed after closing', inject(function(popupMenu) {

      // given
      popupMenu.registerProvider('menu', menuProvider);
      popupMenu.open({}, 'menu', { x: 100, y: 100 });

      // when
      popupMenu.close();

      // then
      expect(popupMenu.isOpen()).to.be.false;
    }));

  });


  describe('#trigger', function() {

    it('should trigger the right action handler', inject(function(popupMenu) {

      // given
      popupMenu.registerProvider('test-menu', {
        getEntries: function() {
          return [
            {
              id: '1',
              label: 'Entry 1',
              className: 'Entry_1',
              action: function(event, entry) {
                return 'Entry 1';
              }
            }, {
              id: '2',
              label: 'Entry 2',
              className: 'Entry_2',
              action: function(event, entry) {
                return 'Entry 2';
              }
            }
          ];
        },
        getHeaderEntries: function() {
          return [
            {
              id: '3',
              label: 'Entry 3',
              className: 'Entry_3',
              action: function(event, entry) {
                return 'Entry 3';
              }
            }
          ];
        }
      });

      popupMenu.open({}, 'test-menu', { x: 100, y: 100 });

      var entry = queryEntry('2');
      var headerEntry = queryEntry('3');

      // when
      var triggerEntry = popupMenu.trigger(globalEvent(entry, { x: 0, y: 0 }));
      var triggerHeaderEntry = popupMenu.trigger(globalEvent(headerEntry, { x: 0, y: 0 }));

      // then
      expect(triggerEntry).to.eql('Entry 2');
      expect(triggerHeaderEntry).to.eql('Entry 3');
    }));


    describe('complex handler', function() {

      it('should trigger click', inject(function(popupMenu) {

        // given
        popupMenu.registerProvider('test-menu', {
          getEntries: function() {
            return [
              {
                id: '1',
                label: 'Entry 1',
                className: 'Entry_1',
                action: {
                  click: () => 'Entry 1 click',
                  dragstart: () => 'Entry 1 dragstart'
                }
              }
            ];
          },
          getHeaderEntries: function() {
            return [
              {
                id: '2',
                label: 'Entry 2',
                className: 'Entry_2',
                action: {
                  click: () => 'Entry 2 click'
                }
              }
            ];
          }
        });

        popupMenu.open({}, 'test-menu', { x: 100, y: 100 });

        var entry = queryEntry('1');
        var headerEntry = queryEntry('2');

        // when
        var triggerEntry = popupMenu.trigger(globalEvent(entry, { x: 0, y: 0 }));
        var triggerHeaderEntry = popupMenu.trigger(globalEvent(headerEntry, { x: 0, y: 0 }));

        // then
        expect(triggerEntry).to.eql('Entry 1 click');
        expect(triggerHeaderEntry).to.eql('Entry 2 click');
      }));


      it('should trigger dragstart', inject(function(popupMenu) {

        // given
        popupMenu.registerProvider('test-menu', {
          getEntries: function() {
            return [
              {
                id: '1',
                label: 'Entry 1',
                className: 'Entry_1',
                action: {
                  click: () => 'Entry 1 click',
                  dragstart: () => 'Entry 1 dragstart'
                }
              }
            ];
          }
        });

        popupMenu.open({}, 'test-menu', { x: 100, y: 100 });

        var entry = queryEntry('1');

        // when
        var triggerEntry = popupMenu.trigger(globalEvent(entry, { x: 0, y: 0 }), null, 'dragstart');

        // then
        expect(triggerEntry).to.eql('Entry 1 dragstart');
      }));

    });

  });


  describe('events integration', function() {

    it('should fire "popupMenu.trigger"', inject(function(popupMenu, eventBus) {

      // given
      var triggerSpy = spy();
      eventBus.on('popupMenu.trigger', triggerSpy);

      popupMenu.registerProvider('test-menu', {
        getEntries: function() {
          return [ {
            id: '1',
            label: 'Entry 1',
            action: () => {}
          } ];
        }
      });

      popupMenu.open({}, 'test-menu', { x: 100, y: 100 });

      var entry = queryEntry('1');
      var event = globalEvent(entry, { x: 0, y: 0 });

      // when
      popupMenu.trigger(event);

      // then
      expect(triggerSpy).to.have.been.calledOnce;
      expect(triggerSpy.getCall(0).args[1]).to.eql({
        entry: { ...popupMenu._getEntry('1'), id: '1' },
        event
      });
    }));

  });


  describe('with updater', function() {

    it('should allow to add entries', inject(function(popupMenu) {

      // given
      var plainProvider = new Provider({ entryA: { className: 'plain' } }),
          updatingProvider = new Provider(function() {
            return function(entries) {
              return assign(entries, { entryB: { className: 'updating' } });
            };
          });

      popupMenu.registerProvider('menu', plainProvider);
      popupMenu.registerProvider('menu', updatingProvider);

      // when
      popupMenu.open({}, 'menu', { x: 100, y: 100 });

      // then
      var first = queryPopup('.plain'),
          second = queryPopup('.updating');

      expect(first).to.exist;
      expect(second).to.exist;
    }));


    it('should allow to add header entries', inject(function(popupMenu) {

      // given
      var headerEntriesProvider = new Provider(null, function() {
        return function(entries) {
          return assign(entries, { entryB: { className: 'header' } });
        };
      });

      popupMenu.registerProvider('menu', headerEntriesProvider);

      // when
      popupMenu.open({}, 'menu', { x: 100, y: 100 });

      // then
      var element = queryPopup('.header');

      expect(element).to.exist;
    }));


    it('should allow to update entries', inject(function(popupMenu) {

      // given
      var plainProvider = new Provider({ entryA: { action: function() {} } }),
          updatingProvider = new Provider(function() {
            return function(entries) {
              return assign(entries, { entryA: { className: 'special-entry' } });
            };
          });

      popupMenu.registerProvider('menu', plainProvider);
      popupMenu.registerProvider('menu', updatingProvider);

      // when
      popupMenu.open({}, 'menu', { x: 100, y: 100 });

      // then
      var element = queryEntry('entryA');
      expect(element).to.exist;

      var name = domQuery('.djs-popup-entry-name', element);
      expect(domClasses(name).contains('special-entry')).to.be.true;
    }));


    it('should allow to remove entries', inject(function(popupMenu) {

      // given
      var plainProvider = new Provider({ entryA: {} }),
          updatingProvider = new Provider(function() {
            return function(entries) {
              return {};
            };
          });

      popupMenu.registerProvider('menu', plainProvider);
      popupMenu.registerProvider('menu', updatingProvider);

      // when
      var isEmpty = popupMenu.isEmpty({}, 'menu');

      // then
      expect(isEmpty).to.be.true;
    }));

  });


  describe('integration', function() {

    describe('events', function() {

      afterEach(restore);


      it('should refresh (element.changed)',inject(function(eventBus, popupMenu) {

        // given
        popupMenu.registerProvider('menu', menuProvider);

        const element = { id: 'foo' };

        popupMenu.open(element, 'menu', { x: 100, y: 100 });

        const refreshSpy = spy();

        eventBus.on('popupMenu.refresh', refreshSpy);

        // when
        eventBus.fire('element.changed', {
          element
        });

        // then
        expect(refreshSpy).to.have.been.calledOnce;
      }));


      it('should not refresh (element.changed)',inject(function(eventBus, popupMenu) {

        // given
        popupMenu.registerProvider('menu', menuProvider);

        popupMenu.open({ id: 'foo' }, 'menu', { x: 100, y: 100 });

        const refreshSpy = spy();

        eventBus.on('popupMenu.refresh', refreshSpy);

        // when
        eventBus.fire('element.changed', {
          element: { id: 'bar' }
        });

        // then
        expect(refreshSpy).not.to.have.been.called;
      }));


      it('should close (contextPad.close)', inject(function(popupMenu, eventBus) {

        // given
        popupMenu.registerProvider('menu', menuProvider);

        popupMenu.open({}, 'menu', { x: 100, y: 100 });

        // when
        eventBus.fire('contextPad.close');

        // then
        var open = popupMenu.isOpen();

        expect(open).to.be.false;
      }));


      it('should close (canvas.viewbox.changing)', inject(function(popupMenu, eventBus) {

        // given
        popupMenu.registerProvider('menu', menuProvider);

        popupMenu.open({}, 'menu', { x: 100, y: 100 });

        // when
        eventBus.fire('canvas.viewbox.changing');

        // then
        var open = popupMenu.isOpen();

        expect(open).to.be.false;
      }));


      it('should correctly unsubscribe when closed via #close', inject(
        function(popupMenu, eventBus) {

          // given
          popupMenu.registerProvider('menu', menuProvider);

          popupMenu.open({}, 'menu', { x: 100, y: 100 });
          popupMenu.close();

          var closeSpy = spy(popupMenu, 'close');

          // when
          eventBus.fire('canvas.viewbox.changing');

          // then
          expect(closeSpy).to.not.have.been.called;
        }
      ));

    });

  });


  describe('entries', function() {

    it('should add standard class to entry', inject(function(popupMenu) {

      // given
      var testMenuProvider = {
        getEntries: function() {
          return [
            { id: '1', label: 'Entry 1' },
            { id: '2', label: 'Entry 2' }
          ];
        }
      };

      popupMenu.registerProvider('test-menu', testMenuProvider);

      // when
      popupMenu.open({}, 'test-menu', { x: 100, y: 100 });

      // then
      var elements = queryPopupAll('.entry');

      expect(elements).to.have.length(2);
      expect(elements[0]).to.equal(queryEntry('1'));
      expect(elements[1]).to.equal(queryEntry('2'));
    }));


    it('should add custom class to entry if specfied', inject(function(popupMenu) {

      // given
      var testMenuProvider = {
        getEntries: function() {
          return [
            {
              id: '1',
              label: 'Entry 1'
            },
            {
              id: '2',
              label: 'Entry 2 - special',
              className: 'special-entry cls2 cls3'
            }
          ];
        }
      };

      popupMenu.registerProvider('test-menu', testMenuProvider);

      // when
      popupMenu.open({}, 'test-menu', { x: 100, y: 100 });

      // then
      var element = queryEntry('2');
      expect(element.textContent).to.eql('Entry 2 - special');

      var name = domQuery('.djs-popup-entry-name', element);
      expect(name.className).to.eql('djs-popup-entry-name special-entry cls2 cls3');
    }));


    it('should name the css classes correctly', inject(function(popupMenu) {

      // given
      var testMenuProvider = new Provider(
        function() {
          return {
            '1': { label: 'Entry 1' },
            '2': { label: 'Entry 2' }
          };
        },
        function() {
          return { 'A': { label: 'Header Entry A' } };
        }
      );

      popupMenu.registerProvider('test-menu', testMenuProvider);

      // when
      popupMenu.open({}, 'test-menu', { x: 100, y: 100 });

      var popupBody = queryPopup('.djs-popup-body');
      var popupHeader = queryPopup('.djs-popup-header');

      // then
      expect(domQueryAll('.djs-popup-body .entry', popupBody)).to.have.length(2);
      expect(domQueryAll('.djs-popup-header .entry', popupHeader)).to.have.length(1);
    }));


    it('should add an image if specified', inject(function(popupMenu) {

      // given
      var testMenuProvider = {
        getEntries: function() {
          return [
            {
              id: '1',
              imageUrl: testImage,
              className: 'image-1'
            }
          ];
        },
        getHeaderEntries: function() { return []; }
      };

      // when
      popupMenu.registerProvider('test-menu', testMenuProvider);
      popupMenu.open({}, 'test-menu', { x: 100, y: 100 });

      // then
      var img = queryPopup('.image-1 img');

      expect(img).to.exist;
      expect(img.getAttribute('src')).to.eql(testImage);
    }));


    it('should add icon as html if specified', inject(function(popupMenu) {

      // given
      var testMenuProvider = {
        getEntries: function() {
          return [
            {
              id: '1',
              imageHtml: '<svg height="100" width="100"><circle cx="50" cy="50" r="40" stroke="black" stroke-width="3" fill="red" /></svg>',
              className: 'image-1'
            }
          ];
        },
        getHeaderEntries: function() { return []; }
      };

      // when
      popupMenu.registerProvider('test-menu', testMenuProvider);
      popupMenu.open({}, 'test-menu', { x: 100, y: 100 });

      // then
      var svg = queryPopup('.image-1 svg');
      expect(svg).to.exist;
    }));


    it('should NOT allow XSS via imageUrl', inject(function(popupMenu) {

      // given
      var testMenuProvider = {
        getEntries: function() {
          return [
            {
              id: '1',
              imageUrl: testImage,
              className: 'image-1'
            }
          ];
        },
        getHeaderEntries: function() { return []; }
      };

      // when
      popupMenu.registerProvider('test-menu', testMenuProvider);
      popupMenu.open({}, 'test-menu', { x: 100, y: 100 });

      // then
      var injected = queryPopup('marquee');
      expect(injected).not.to.exist;
    }));


    it('should add description if specified', inject(function(popupMenu) {

      // given
      var testMenuProvider = {
        getEntries: function() {
          return [
            {
              id: '1',
              description: 'This is a description'
            }
          ];
        },
        getHeaderEntries: function() { return []; }
      };

      // when
      popupMenu.registerProvider('test-menu', testMenuProvider);
      popupMenu.open({}, 'test-menu', { x: 100, y: 100 });

      // then
      var description = queryPopup('.djs-popup-entry-description');

      expect(description).to.exist;
      expect(description.textContent).to.eql('This is a description');
    }));


    it('should add docRef if specified', inject(function(popupMenu) {

      // given
      var testMenuProvider = {
        getEntries: function() {
          return [
            {
              id: '1',
              documentationRef: '#',
              label: 'with documentation ref'
            }
          ];
        }
      };

      // when
      popupMenu.registerProvider('test-menu', testMenuProvider);
      popupMenu.open({}, 'test-menu', { x: 100, y: 100 });

      // then
      var link = queryPopup('a.djs-popup-entry-docs');

      expect(link).to.exist;

      // but when
      link.click();

      // then
      // menu shall remain open
      expect(popupMenu.isOpen()).to.be.true;
    }));

  });


  describe('scroll selected into view', function() {

    afterEach(restore);


    var entries = [
      { id: '1', label: 'Entry 1' },
      { id: '2', label: 'Entry 2' },
      { id: '3', label: 'Entry 3' }
    ];

    var testMenuProvider = {
      getEntries: function() {
        return entries;
      }
    };


    it('should NOT scroll on open', inject(async function(popupMenu) {

      // given
      var scrollSpy = spyScrollIntoView();

      popupMenu.registerProvider('test-menu', testMenuProvider);

      // when
      await act(function() {
        popupMenu.open({}, 'test-menu', { x: 100, y: 100 });
      });

      // then
      expect(scrollSpy).not.to.have.been.called;
    }));


    it('should scroll on keyboard navigation', inject(async function(popupMenu) {

      // given
      popupMenu.registerProvider('test-menu', testMenuProvider);

      await act(function() {
        popupMenu.open({}, 'test-menu', { x: 100, y: 100 });
      });

      var scrollSpy = spyScrollIntoView();

      // when
      await act(function() {
        queryPopup('.djs-popup').dispatchEvent(keyDown('ArrowDown'));
      });

      // then
      await expectSelected('Entry 2');

      expect(scrollSpy).to.have.been.called;
    }));


    it('should NOT scroll on mouse hover', inject(async function(popupMenu) {

      // given
      popupMenu.registerProvider('test-menu', testMenuProvider);

      await act(function() {
        popupMenu.open({}, 'test-menu', { x: 100, y: 100 });
      });

      var scrollSpy = spyScrollIntoView();

      // when
      await act(function() {
        queryEntry('3').dispatchEvent(new MouseEvent('mouseenter'));
      });

      // then
      await expectSelected('Entry 3');

      expect(scrollSpy).not.to.have.been.called;
    }));


    it('should NOT scroll on mouse hover after keyboard navigation', inject(async function(popupMenu) {

      // given
      popupMenu.registerProvider('test-menu', testMenuProvider);

      await act(function() {
        popupMenu.open({}, 'test-menu', { x: 100, y: 100 });
      });

      // navigate with keyboard first
      await act(function() {
        queryPopup('.djs-popup').dispatchEvent(keyDown('ArrowDown'));
      });

      await expectSelected('Entry 2');

      var scrollSpy = spyScrollIntoView();

      // when
      await act(function() {
        queryPopup('.djs-popup-results').dispatchEvent(mouseMove());
        queryEntry('3').dispatchEvent(new MouseEvent('mouseenter'));
      });

      // then
      await expectSelected('Entry 3');

      expect(scrollSpy).not.to.have.been.called;
    }));

  });


  describe('mouse navigation', function() {

    afterEach(restore);


    var entries = [
      { id: '1', label: 'Entry 1' },
      { id: '2', label: 'Entry 2' },
      { id: '3', label: 'Entry 3' }
    ];

    var testMenuProvider = {
      getEntries: function() {
        return entries;
      }
    };


    it('should select on mouse hover', inject(async function(popupMenu) {

      // given
      popupMenu.registerProvider('test-menu', testMenuProvider);

      await act(function() {
        popupMenu.open({}, 'test-menu', { x: 100, y: 100 });
      });

      // when
      await act(function() {
        queryPopup('.djs-popup-results').dispatchEvent(mouseMove());
        queryEntry('3').dispatchEvent(new MouseEvent('mouseenter'));
      });

      // then
      await expectSelected('Entry 3');
    }));


    it('should NOT steal selection on mouse enter while navigating with keyboard', inject(async function(popupMenu) {

      // given
      popupMenu.registerProvider('test-menu', testMenuProvider);

      await act(function() {
        popupMenu.open({}, 'test-menu', { x: 100, y: 100 });
      });

      await act(function() {
        queryPopup('.djs-popup').dispatchEvent(keyDown('ArrowDown'));
      });

      await expectSelected('Entry 2');

      // when
      await act(function() {
        queryEntry('3').dispatchEvent(new MouseEvent('mouseenter'));
      });

      // then
      await expectSelected('Entry 2');
    }));


    it('should deselect on mouse leave', inject(async function(popupMenu) {

      // given
      popupMenu.registerProvider('test-menu', testMenuProvider);

      await act(function() {
        popupMenu.open({}, 'test-menu', { x: 100, y: 100 });
      });

      await act(function() {
        queryPopup('.djs-popup-results').dispatchEvent(mouseMove());
        queryEntry('3').dispatchEvent(new MouseEvent('mouseenter'));
      });

      await expectSelected('Entry 3');

      // when
      await act(function() {
        queryEntry('3').dispatchEvent(new MouseEvent('mouseleave'));
      });

      // then
      expect(queryPopup('.entry.selected')).not.to.exist;
    }));


    it('should NOT deselect on mouse leave while navigating with keyboard', inject(async function(popupMenu) {

      // given
      popupMenu.registerProvider('test-menu', testMenuProvider);

      await act(function() {
        popupMenu.open({}, 'test-menu', { x: 100, y: 100 });
      });

      await act(function() {
        queryPopup('.djs-popup').dispatchEvent(keyDown('ArrowDown'));
      });

      await expectSelected('Entry 2');

      // when
      await act(function() {
        queryEntry('2').dispatchEvent(new MouseEvent('mouseleave'));
      });

      // then
      await expectSelected('Entry 2');
    }));

  });


  describe('search', function() {

    var testMenuProvider = {
      getEntries: function() {
        return [
          {
            id: 'a',
            label: 'Alpha'
          },
          {
            id: 'b',
            label: 'Bravo'
          },
          {
            id: 'c',
            label: 'Charlie'
          },
          {
            id: 'search',
            label: 'Delta',
            search: 'search'
          },
          {
            id: 'description',
            label: 'Echo',
            description: 'description'
          },
          {
            id: 'hidden',
            label: 'Foxtrot',
            rank: -1
          }
        ];
      }
    };


    it('should not be searchable (<= 5 entries)', inject(async function(popupMenu) {

      // given
      popupMenu.registerProvider('test-menu', {
        getEntries: function() {
          return [
            {
              id: 'foo',
              label: 'Foo'
            },
            {
              id: 'bar',
              label: 'Bar'
            },
            {
              id: 'baz',
              label: 'Baz',
              search: 'Bar'
            }
          ];
        }
      });

      popupMenu.open({}, 'test-menu', { x: 100, y: 100 }, { search: true });

      // when
      const search = queryPopup('.djs-popup-search');

      // then
      expect(search).not.to.exist;
    }));


    it('should show search results (matching label)', inject(async function(popupMenu) {

      // given
      popupMenu.registerProvider('test-menu', testMenuProvider);
      popupMenu.open({}, 'test-menu', { x: 100, y: 100 }, { search: true });

      // when
      await triggerSearch('alpha');

      // then
      await expectEntries([ 'Alpha' ]);
    }));


    it('should show search results (matching search)', inject(async function(popupMenu) {

      // given
      popupMenu.registerProvider('test-menu', testMenuProvider);
      popupMenu.open({}, 'test-menu', { x: 100, y: 100 }, { search: true });

      // when
      await triggerSearch('search');

      // then
      await expectEntries([ 'Delta' ]);
    }));


    it('should show search results (matching description)', inject(async function(popupMenu) {

      // given
      popupMenu.registerProvider('test-menu', testMenuProvider);
      popupMenu.open({}, 'test-menu', { x: 100, y: 100 }, { search: true });

      // when
      await triggerSearch('description');

      // then
      await expectEntries([ 'Echo' ]);
    }));


    it('should show search results (prioritizing search over description)', inject(async function(popupMenu) {

      // given
      popupMenu.registerProvider('test-menu', {
        getEntries: function() {
          return [
            {
              id: 'search',
              label: 'First',
              search: 'search'
            },
            {
              id: 'description',
              label: 'Second',
              description: 'search things'
            },
            {
              id: 'other-1',
              label: 'Other 1'
            },
            {
              id: 'other-2',
              label: 'Other 2'
            },
            {
              id: 'other-3',
              label: 'Other 3'
            },
            {
              id: 'other-4',
              label: 'Other 4'
            }
          ];
        }
      });
      popupMenu.open({}, 'test-menu', { x: 100, y: 100 }, { search: true });

      // when
      await triggerSearch('search');

      // then
      await expectEntries([ 'First', 'Second' ]);
    }));


    it('should show search results (matching label & search)', inject(async function(popupMenu) {

      // given
      popupMenu.registerProvider('test-menu', testMenuProvider);
      popupMenu.open({}, 'test-menu', { x: 100, y: 100 }, { search: true });

      // when
      await triggerSearch('delta search');

      // then
      await expectEntries([ 'Delta' ]);
    }));


    it('should always select first', inject(async function(popupMenu) {

      // given
      const entries = [
        { id: '1', label: 'Hugging' },
        { id: '2', label: 'Human' },
        { id: '3', label: 'World' },
        { id: '4', label: 'Entry 4' },
        { id: '5', label: 'Entry 5' },
        { id: '6', label: 'Entry 6' }
      ];

      const provider = new Provider(entrySet(entries), { });
      popupMenu.registerProvider('test-menu', provider);
      popupMenu.open({}, 'test-menu', { x: 100, y: 100 }, { search: true });

      // when
      await triggerSearch('hug');

      // then
      await expectEntries([ 'Hugging' ]);
      await expectSelected('Hugging');

      // but when
      await triggerSearch('hu');

      // then
      await expectEntries([ 'Human', 'Hugging' ]);
      await expectSelected('Human');
    }));


    it('should handle whitespace only search', inject(async function(popupMenu) {

      // given
      popupMenu.registerProvider('test-menu', testMenuProvider);
      popupMenu.open({}, 'test-menu', { x: 100, y: 100 }, { search: true });

      // when
      await triggerSearch('   ');

      // then
      await expectEntries([
        'Alpha',
        'Bravo',
        'Charlie',
        'Delta',
        'Echo'
      ]);
    }));


    describe('ranking', function() {

      it('should hide rank < 0 items', inject(async function(popupMenu) {

        // given
        popupMenu.registerProvider('test-menu', testMenuProvider);

        // when
        popupMenu.open({}, 'test-menu', { x: 100, y: 100 }, { search: true });

        // then
        await expectEntries([
          'Alpha',
          'Bravo',
          'Charlie',
          'Delta',
          'Echo'
        ]);
      }));


      it('should show rank < 0 if filtered', inject(async function(popupMenu) {

        // given
        popupMenu.registerProvider('test-menu', testMenuProvider);
        popupMenu.open({}, 'test-menu', { x: 100, y: 100 }, { search: true });

        // when
        await triggerSearch('foxtrot');

        // then
        await expectEntries([ 'Foxtrot' ]);
      }));

    });


    describe('keywords', function() {

      it('should find actions', inject(async function(popupMenu) {

        // given
        const provider = new Provider(entrySet(exampleEntries), { });
        popupMenu.registerProvider('test-menu', provider);
        popupMenu.open({}, 'test-menu', { x: 100, y: 100 }, { search: true });

        // when
        await triggerSearch('create issue');

        // then
        await expectEntries([
          'GitHub Outbound Connector',
          'GitLab Outbound Connector',
          'GitHub Webhook Start Event Connector',
          'GitHub Webhook Intermediate Catch Event Connector'
        ]);
      }));


      it('should find AI tools', inject(async function(popupMenu) {

        // given
        const provider = new Provider(entrySet(exampleEntries), { });
        popupMenu.registerProvider('test-menu', provider);
        popupMenu.open({}, 'test-menu', { x: 100, y: 100 }, { search: true });

        // when
        await triggerSearch('open ai');

        // then
        await expectEntries([
          'OpenAI Outbound Connector',
          'Azure OpenAI Connector'
        ]);
      }));

    });


    describe('keyword inheritance (nested entries)', function() {

      function nestedProvider(github) {
        return {
          getPopupMenuEntries: function() {
            return {
              github,
              'filler-1': { label: 'Filler 1', action: function() {} },
              'filler-2': { label: 'Filler 2', action: function() {} },
              'filler-3': { label: 'Filler 3', action: function() {} },
              'filler-4': { label: 'Filler 4', action: function() {} },
              'filler-5': { label: 'Filler 5', action: function() {} }
            };
          }
        };
      }


      it('should find leaf by ancestor search keyword', inject(async function(popupMenu) {

        // given
        popupMenu.registerProvider('test-menu', nestedProvider({
          label: 'GitHub Connector',
          search: 'github',
          entries: {
            'create-issue': { label: 'Create Issue', action: function() {} }
          }
        }));

        popupMenu.open({}, 'test-menu', { x: 100, y: 100 }, { search: true });

        // when
        await triggerSearch('github');

        // then
        await expectEntries([ 'Create Issue' ]);
      }));


      it('should match ancestor and leaf keywords combined', inject(async function(popupMenu) {

        // given
        popupMenu.registerProvider('test-menu', {
          getPopupMenuEntries: function() {
            return {
              github: {
                label: 'GitHub Connector',
                search: 'github',
                entries: {
                  'create-issue': { label: 'Create Issue', search: 'ticket', action: function() {} },
                  'list-issues': { label: 'List Issues', action: function() {} }
                }
              },
              'filler-1': { label: 'Filler 1', action: function() {} },
              'filler-2': { label: 'Filler 2', action: function() {} },
              'filler-3': { label: 'Filler 3', action: function() {} },
              'filler-4': { label: 'Filler 4', action: function() {} }
            };
          }
        });

        popupMenu.open({}, 'test-menu', { x: 100, y: 100 }, { search: true });

        // when
        await triggerSearch('github ticket');

        // then
        await expectEntries([ 'Create Issue' ]);
      }));


      it('should inherit keywords across multiple levels', inject(async function(popupMenu) {

        // given
        popupMenu.registerProvider('test-menu', nestedProvider({
          label: 'GitHub Connector',
          search: 'github',
          entries: {
            issues: {
              label: 'Issues',
              search: 'issue',
              entries: {
                'open-ticket': { label: 'Open ticket', action: function() {} }
              }
            }
          }
        }));

        popupMenu.open({}, 'test-menu', { x: 100, y: 100 }, { search: true });

        // when
        await triggerSearch('github issue');

        // then
        await expectEntries([ 'Open ticket' ]);
      }));


      it('should not leak keywords to sibling subtrees', inject(async function(popupMenu) {

        // given
        popupMenu.registerProvider('test-menu', {
          getPopupMenuEntries: function() {
            return {
              github: {
                label: 'GitHub Connector',
                search: 'github',
                entries: {
                  'create-issue': { label: 'Create Issue', action: function() {} }
                }
              },
              gitlab: {
                label: 'GitLab Connector',
                search: 'gitlab',
                entries: {
                  'create-mr': { label: 'Create Merge Request', action: function() {} }
                }
              },
              'filler-1': { label: 'Filler 1', action: function() {} },
              'filler-2': { label: 'Filler 2', action: function() {} },
              'filler-3': { label: 'Filler 3', action: function() {} },
              'filler-4': { label: 'Filler 4', action: function() {} }
            };
          }
        });

        popupMenu.open({}, 'test-menu', { x: 100, y: 100 }, { search: true });

        // when
        await triggerSearch('github');

        // then
        await expectEntries([ 'Create Issue' ]);
      }));

    });


    it('should render entry if no search results', inject(async function(popupMenu) {

      // given
      const menuProvider = {
        ...testMenuProvider,
        getEmptyPlaceholder: () => 'No matching entries found.'
      };

      popupMenu.registerProvider('test-menu', menuProvider);
      popupMenu.open({}, 'test-menu', { x: 100, y: 100 }, { search: true });

      // when
      await triggerSearch('foobar');

      // then
      await expectEntries([ ]);

      var noSearchResultsNode = queryPopup('.djs-popup-no-results');

      expect(noSearchResultsNode).to.exist;
      expect(noSearchResultsNode.textContent).to.eql('No matching entries found.');
    }));


    it('should render custom entry if no search results', inject(async function(popupMenu) {

      // given
      const menuProvider = {
        ...testMenuProvider,
        getEmptyPlaceholder: () => {
          return search => html`<h1 class="custom-empty-placeholder">${ search }</h1>`;
        }
      };

      popupMenu.registerProvider('test-menu', menuProvider);

      popupMenu.open({}, 'test-menu', { x: 100, y: 100 }, { search: true });

      // when
      await triggerSearch('foobar');

      // then
      await expectEntries([ ]);

      var noSearchResultsNode = queryPopup('.djs-popup-no-results');

      expect(noSearchResultsNode).to.exist;

      var customNode = domQuery('.custom-empty-placeholder', noSearchResultsNode);

      expect(customNode).to.exist;
      expect(customNode.textContent).to.eql('foobar');
    }));

  });


  describe('singleton handling', function() {

    it('should update the popup menu, when it is opened again' , inject(
      function(popupMenu) {

        // given
        var popupMenu1 = {
          getEntries: function() {
            return [
              { id: '1', label: 'Entry 1' },
              { id: '2', label: 'Entry 2' }
            ];
          }
        };

        popupMenu.registerProvider('popup-menu1', popupMenu1);

        var popupMenu2 = {
          getEntries: function() {
            return [
              { id: '3', label: 'Entry A' },
              { id: '4', label: 'Entry B' }
            ];
          }
        };

        popupMenu.registerProvider('popup-menu2', popupMenu2);

        // when
        popupMenu.open({}, 'popup-menu1', { x: 100, y: 100 });
        popupMenu.open({}, 'popup-menu2', { x: 200, y: 200 });

        var container = getPopupContainer(popupMenu);

        // then
        expect(queryPopup('.popup-menu1')).to.be.null;
        expect(queryPopup('.popup-menu2')).not.to.be.null;

        var popupEl = container.childNodes[0];
        expect(popupEl.style.left).to.eql('200px');
        expect(popupEl.style.top).to.eql('200px');
        expect(domClasses(popupEl).has('popup-menu2')).to.be.true;

        var group = getGroup('default');

        expect(group.childNodes[0].textContent).to.eql('Entry A');
        expect(group.childNodes[1].textContent).to.eql('Entry B');
      }
    ));

  });


  describe('header', function() {

    it('should throw an error, if the id of a header entry is not set', inject(
      function(popupMenu) {

        // when
        popupMenu.registerProvider('test-menu', {
          getEntries: function() {
            return [ { label: 'foo' } ];
          }
        });

        // then
        expect(function() {
          popupMenu.open({}, 'test-menu', { x: 100, y: 100 });
        }).to.throw('entry ID is missing');
      }
    ));


    it('should be attached to the top of the popup menu, if set', inject(
      function(popupMenu) {

        // when
        popupMenu.registerProvider('menu', menuProvider);
        popupMenu.open({}, 'menu', { x: 100, y: 100 });

        // then
        var popupHeader = queryPopup('.djs-popup .header');
        expect(domQuery('.djs-popup-header .entry', popupHeader)).to.exist;
      }
    ));


    it('should add custom class to header entry if specified', inject(function(popupMenu) {

      // given
      var testMenuProvider = {
        getHeaderEntries: function() {
          return [ { id: '1', className: 'header-entry-1' } ];
        },
        getEntries: function() {
          return [ { id: '2', label: 'foo' } ];
        }
      };

      // when
      popupMenu.registerProvider('test-menu', testMenuProvider);
      popupMenu.open({}, 'test-menu', { x: 100, y: 100 });

      // then
      var element = queryPopup('.header-entry-1');
      expect(element.className).to.eql('entry header-entry-1');
    }));


    it('should add an image to the header section, if specified', inject(function(popupMenu) {

      // given
      var testMenuProvider = {
        getHeaderEntries: function() {
          return [
            {
              id: '1',
              imageUrl: testImage,
              className: 'image-1'
            }
          ];
        },
        getEntries: function() { return []; }
      };

      // when
      popupMenu.registerProvider('test-menu', testMenuProvider);
      popupMenu.open({}, 'test-menu', { x: 100, y: 100 });

      // then
      var img = queryPopup('.image-1 img');

      expect(img).to.exist;
      expect(img.getAttribute('src')).to.eql(testImage);
    }));


    it('should add an image as html to the header section, if specified', inject(function(popupMenu) {

      // given
      var testMenuProvider = {
        getHeaderEntries: function() {
          return [
            {
              id: '1',
              imageHtml: '<svg height="100" width="100"><circle cx="50" cy="50" r="40" stroke="black" stroke-width="3" fill="red" /></svg>',
              className: 'image-1'
            }
          ];
        },
        getEntries: function() { return []; }
      };

      // when
      popupMenu.registerProvider('test-menu', testMenuProvider);
      popupMenu.open({}, 'test-menu', { x: 100, y: 100 });

      // then
      var svg = queryPopup('.image-1 svg');

      expect(svg).to.exist;
    }));


    it('should NOT allow XSS via imageUrl', inject(function(popupMenu) {

      // given
      var testMenuProvider = {
        getHeaderEntries: function() {
          return [
            {
              id: '1',
              imageUrl: '"><marquee />'
            }
          ];
        },
        getEntries: function() { return []; }
      };

      // when
      popupMenu.registerProvider('test-menu', testMenuProvider);
      popupMenu.open({}, 'test-menu', { x: 100, y: 100 });

      // then
      var injected = queryPopup('marquee');
      expect(injected).not.to.exist;
    }));


    it('should add a labeled element to the header section, if specified', inject(
      function(popupMenu) {

        // given
        var testMenuProvider = {
          getHeaderEntries: function() {
            return [ { id: '1', label: 'foo', className: 'label-1' } ];
          },
          getEntries: function() { return []; }
        };

        // when
        popupMenu.registerProvider('test-menu', testMenuProvider);
        popupMenu.open({}, 'test-menu', { x: 100, y: 100 });

        // then
        var element = queryPopup('.label-1');
        expect(element.textContent).to.eql('foo');
      }
    ));


    it('should throw an error if the position argument is missing', inject(
      function(popupMenu) {

        // given
        popupMenu.registerProvider('menu', menuProvider);

        // then
        expect(function() {
          popupMenu.open({}, 'menu');
        }).to.throw('position is missing');
      }
    ));


    it('should only render body if entries exist', inject(function(popupMenu) {

      // when
      var testMenuProvider = {
        getEntries: function() {
          return [ ]; }
      };

      popupMenu.registerProvider('test-menu', testMenuProvider);
      popupMenu.open({}, 'test-menu', { x: 100, y: 100 });

      // then
      expect(queryPopup('.djs-popup-header')).not.to.exist;
      expect(queryPopup('.djs-popup-body')).not.to.exist;
    }));


    it('should trigger action on click', inject(function(popupMenu) {

      // given
      var actionListener = spy();

      var testProvider = {
        getHeaderEntries: function() {
          return [ {
            id: '1',
            action: actionListener,
            label: 'foo'
          } ];
        },
        getEntries: function() { return []; }
      };

      // when
      popupMenu.registerProvider('test-menu', testProvider);
      popupMenu.open({}, 'test-menu', { x: 100, y: 100 });

      var entry = queryPopup('.djs-popup-header .entry');

      // when
      entry.click();

      // then
      expect(actionListener).to.have.been.called;
    }));


    it('should add disabled and active classes', inject(function(popupMenu) {

      // given
      var entry;

      var testMenuProvider = {
        getHeaderEntries: function() {
          return [
            {
              id: 'foo',
              active: true,
              disabled: true,
              label: 'foo'
            }
          ];
        },
        getEntries: function() { return []; }
      };

      // when
      popupMenu.registerProvider('test-menu', testMenuProvider);
      popupMenu.open({}, 'test-menu', { x: 100, y: 100 });

      // then
      entry = queryPopup('.djs-popup-header .entry[data-id="foo"]');

      expect(domClasses(entry).has('active')).to.be.true;
      expect(domClasses(entry).has('disabled')).to.be.true;
    }));

  });


  // different browsers, different outcomes
  describe('position', function() {

    beforeEach(inject(function(popupMenu, elementRegistry) {

      var customProvider = {
        getEntries: function() {
          return [
            { id: '1', label: 'Entry 1' },
            { id: '2', label: 'Entry 2', active: true },
            { id: '3', label: 'Entry 3' },
            { id: '4', label: 'Entry 4', disabled: true },
            { id: '5', label: 'Entry 5' }
          ];
        },
        getHeaderEntries: function() {
          return [
            { id: 'A', label: 'A' },
            { id: 'B', label: 'B' },
            { id: 'C', label: 'C', active: true },
            { id: 'D', label: 'D', disabled: true },
            { id: 'E', label: 'E', disabled: true }
          ];
        }
      };

      popupMenu.registerProvider('custom-provider', customProvider);

    }));


    it('should open within bounds above', inject(function(popupMenu) {

      // given
      var documentBounds = document.documentElement.getBoundingClientRect();

      var y = documentBounds.height - 40;

      var cursorPosition = { x: documentBounds.left + 100, y };

      // when
      popupMenu.open({}, 'custom-provider', cursorPosition);

      var menu = queryPopup('.djs-popup');

      var menuDimensions = {
        width: menu.scrollWidth,
        height: menu.scrollHeight
      };

      // then
      expect(menu.offsetTop).to.be.closeTo(y - menuDimensions.height, 4);
    }));


    it('should open within bounds below', inject(function(popupMenu) {

      // given
      var documentBounds = document.documentElement.getBoundingClientRect();

      var cursorPosition = { x: documentBounds.left + 100, y: documentBounds.top - 5 };

      // when
      popupMenu.open({}, 'custom-provider', cursorPosition);

      var menu = queryPopup('.djs-popup');

      var menuDimensions = {
        width: menu.scrollWidth,
        height: menu.scrollHeight
      };

      // then
      expect(menu.offsetTop).to.be.closeTo(documentBounds.top + menuDimensions.height, 4);
    }));


    it('should open within bounds above (limited client rect height)', inject(

      function(popupMenu) {

        // given
        // limited client rect height
        document.body.style.height = '200px';

        var documentBounds = document.documentElement.getBoundingClientRect();

        var cursorPosition = { x: documentBounds.left + 10, y: documentBounds.top + 150 };

        // when
        popupMenu.open({}, 'custom-provider', { x: 100, y: 150, cursor: cursorPosition });

        var menu = queryPopup('.djs-popup');

        // then
        expect(menu.offsetTop).to.equal(10);
      }
    ));


    it('should open within bounds to the left', inject(function(popupMenu) {

      // given
      var documentBounds = document.documentElement.getBoundingClientRect();

      var cursorPosition = { x: documentBounds.right, y: documentBounds.top + 100 };

      // when
      popupMenu.open({}, 'custom-provider', cursorPosition);

      var menu = queryPopup('.djs-popup');

      var menuDimensions = {
        width: menu.scrollWidth,
        height: menu.scrollHeight
      };

      expect(menu.offsetLeft).to.be.closeTo(documentBounds.right - menuDimensions.width, 2);
    }));

  });


  describe('scaling', function() {

    var NUM_REGEX = /([+-]?\d*[.]?\d+)(?=,|\))/g;
    var zoomLevels = [ 1.0, 1.2, 3.5, 10, 0.5 ];

    function asVector(scaleStr) {
      if (scaleStr && scaleStr !== 'none') {
        var m = scaleStr.match(NUM_REGEX);

        var x = parseFloat(m[0], 10);
        var y = m[1] ? parseFloat(m[1], 10) : x;

        return {
          x: x,
          y: y
        };
      }
    }

    function scaleVector(element) {
      return asVector(element.style.transform);
    }

    function verifyScales(expectedScales) {

      getDiagramJS().invoke(function(canvas, popupMenu) {

        // given
        popupMenu.registerProvider('menu', menuProvider);

        // test multiple zoom steps
        zoomLevels.forEach(function(zoom, index) {

          var expectedScale = expectedScales[index];

          // when
          canvas.zoom(zoom);

          popupMenu.open({}, 'menu', { x: 100, y: 100 });

          var menu = queryPopup('.djs-popup');

          var actualScale = scaleVector(menu) || { x: 1, y: 1 };

          // then
          expect(actualScale.x).to.eql(actualScale.y);
          expect(actualScale.x).to.be.closeTo(expectedScale, 0.00001);
        });
      });
    }


    it('should not scale by default', function() {

      // given
      var expectedScales = [ 1.0, 1.0, 1.0, 1.0, 1.0 ];

      bootstrapDiagram({
        modules: [
          popupMenuModule,
          modelingModule
        ]
      })();

      // when
      verifyScales(expectedScales);
    });


    it('should not scale without scale config', function() {

      // given
      var expectedScales = [ 1.0, 1.0, 1.0, 1.0, 1.0 ];

      bootstrapDiagram({
        modules: [
          popupMenuModule,
          modelingModule
        ],
        popupMenu: {}
      })();

      // when
      verifyScales(expectedScales);
    });


    it('should scale within the limits set in config', function() {

      // given
      var config = {
        scale: {
          min: 1.0,
          max: 1.2
        }
      };

      var expectedScales = [ 1.0, 1.2, 1.2, 1.2, 1.0 ];

      bootstrapDiagram({
        modules: [
          popupMenuModule,
          modelingModule
        ],
        popupMenu: config
      })();

      // when
      verifyScales(expectedScales);
    });


    it('should scale with scale = true', function() {

      // given
      var config = {
        scale: true
      };

      var expectedScales = zoomLevels;

      bootstrapDiagram({
        modules: [
          popupMenuModule,
          modelingModule
        ],
        popupMenu: config
      })();

      // when
      verifyScales(expectedScales);
    });


    it('should not scale with scale = false', function() {

      // given
      var config = {
        scale: false
      };

      var expectedScales = [ 1.0, 1.0, 1.0, 1.0, 1.0 ];

      bootstrapDiagram({
        modules: [
          popupMenuModule,
          modelingModule
        ],
        popupMenu: config
      })();

      // when
      verifyScales(expectedScales);
    });

  });


  describe('legacy providers', function() {

    function LegacyProvider(entries, headerEntries) {
      this.getEntries = isFunction(entries)
        ? entries
        : function() {
          return entries || [];
        };

      if (headerEntries) {
        this.getHeaderEntries = isFunction(headerEntries)
          ? headerEntries
          : function() {
            return headerEntries;
          };
      }
    }


    it('should add provider', inject(function(popupMenu) {

      // given
      var provider = new LegacyProvider();

      // then
      popupMenu.registerProvider('provider', provider);
    }));


    it('should return true for isEmpty if no entries', inject(function(popupMenu) {

      // when
      popupMenu.registerProvider('entry-menu', new LegacyProvider());

      // then
      expect(popupMenu.isEmpty({}, 'entry-menu')).to.be.true;
    }));


    it('should return false for isEmpty if entries', inject(function(popupMenu) {

      // when
      popupMenu.registerProvider(
        'entry-menu',
        new LegacyProvider([ { id: 'singleEntry' } ])
      );

      // then
      expect(popupMenu.isEmpty({}, 'entry-menu')).to.be.false;
    }));


    it('should open', inject(function(popupMenu) {

      // when
      popupMenu.registerProvider('menu', menuProvider);
      popupMenu.open({}, 'menu', { x: 100, y: 100 });

      // then
      expect(popupMenu.isOpen()).to.be.true;

    }));


    it('should close', inject(function(popupMenu, eventBus) {

      // given
      popupMenu.registerProvider('menu', new LegacyProvider());
      popupMenu.open({}, 'menu', { x: 100, y: 100 });

      var closeSpy = spy();

      eventBus.on('popupMenu.close', closeSpy);

      // when
      popupMenu.close();

      // then
      var open = popupMenu.isOpen();

      expect(open).to.be.false;

      expect(closeSpy).to.have.been.calledOnce;
    }));


    it('should trigger action handler', inject(function(popupMenu) {

      // given
      var entries = [
        {
          id: '1',
          label: 'Entry 1',
          className: 'Entry_1',
          action: function() {
            return 'Entry 1';
          }
        }
      ];

      popupMenu.registerProvider('test-menu', new LegacyProvider(entries));

      popupMenu.open({}, 'test-menu', { x: 100, y: 100 });

      var entry = queryPopup('[data-id="1"]');

      // when
      var trigger = popupMenu.trigger(globalEvent(entry, { x: 0, y: 0 }));

      // then
      expect(trigger).to.eql('Entry 1');
    }));


    it('should throw an error, if the id of a header entry is not set', inject(
      function(popupMenu) {

        // when
        popupMenu.registerProvider(
          'test-menu',
          new LegacyProvider([ { label: 'foo' } ])
        );

        // then
        expect(function() {
          popupMenu.open({}, 'test-menu', { x: 100, y: 100 });
        }).to.throw('entry ID is missing');
      }
    ));


    it('should throw an error, if the id of an entry is not set', inject(
      function(popupMenu) {

        // when
        popupMenu.registerProvider(
          'test-menu',
          new LegacyProvider(null, [ { label: 'foo' } ])
        );

        // then
        expect(function() {
          popupMenu.open({}, 'test-menu', { x: 100, y: 100 });
        }).to.throw('entry ID is missing');
      }
    ));

  });


  describe('modal behavior', function() {

    it('should close when clicking outside of popup menu', inject(async function(popupMenu, eventBus) {

      // given
      const openedSpy = spy();
      const closeSpy = spy();

      eventBus.on('popupMenu.opened', openedSpy);
      eventBus.on('popupMenu.close', closeSpy);

      popupMenu.registerProvider('test-menu', {
        getPopupMenuEntries: function() {
          return {
            foo: { label: 'Foo', action: function() {} }
          };
        }
      });

      await act(() => {
        popupMenu.open({}, 'test-menu', { x: 100, y: 100 });
      });

      // assume
      expect(openedSpy).to.have.been.calledOnce;

      // when
      // clicking outside the popup menu
      document.body.dispatchEvent(new MouseEvent('click', {
        bubbles: true,
        cancelable: true
      }));

      // then
      expect(closeSpy).to.have.been.calledOnce;
      expect(popupMenu.isOpen()).to.be.false;
    }));


    it('should NOT CLOSE when navigating backwards', inject(async function(popupMenu, eventBus) {

      // given
      const openedSpy = spy();
      const closeSpy = spy();

      eventBus.on('popupMenu.opened', openedSpy);
      eventBus.on('popupMenu.close', closeSpy);

      popupMenu.registerProvider('navigate-menu', {
        getPopupMenuEntries: function() {
          return {
            github: {
              label: 'GitHub Connector',
              entries: {
                'create-issue': { label: 'Create Issue', action: function() {} }
              }
            }
          };
        }
      });

      await act(() => {
        popupMenu.open({}, 'navigate-menu', { x: 100, y: 100 });
      });

      // assume
      expect(openedSpy).to.have.been.calledOnce;

      // navigate into nested entry
      withSyncRendering(() => {
        queryEntry('github').dispatchEvent(new MouseEvent('click', {
          bubbles: true,
          cancelable: true
        }));
      });

      await expectEntries([ 'Create Issue' ]);

      // when
      // navigating back detaches the clicked (back) node before the click
      // reaches the document body (see #withSyncRendering)
      withSyncRendering(() => {
        queryPopup('.djs-popup-breadcrumbs-item--back').dispatchEvent(new MouseEvent('click', {
          bubbles: true,
          cancelable: true
        }));
      });

      // then
      // we navigated back to the root entries
      await expectEntries([ 'GitHub Connector' ]);

      // popup menu is still open
      expect(closeSpy).not.to.have.been.called;
    }));


    it('should NOT CLOSE when navigating into nested entries', inject(async function(popupMenu, eventBus) {

      // given
      const openedSpy = spy();
      const closeSpy = spy();

      eventBus.on('popupMenu.opened', openedSpy);
      eventBus.on('popupMenu.close', closeSpy);

      popupMenu.registerProvider('navigate-menu', {
        getPopupMenuEntries: function() {
          return {
            github: {
              label: 'GitHub Connector',
              entries: {
                'create-issue': { label: 'Create Issue', action: function() {} }
              }
            }
          };
        }
      });

      await act(() => {
        popupMenu.open({}, 'navigate-menu', { x: 100, y: 100 });
      });

      // assume
      expect(openedSpy).to.have.been.calledOnce;

      // when
      // navigating into entry
      withSyncRendering(() => {
        queryEntry('github').dispatchEvent(new MouseEvent('click', {
          bubbles: true,
          cancelable: true
        }));
      });

      // then
      // nested entry is shown
      await expectEntries([ 'Create Issue' ]);

      // popup menu is still open
      expect(closeSpy).not.to.have.been.called;
    }));

  });

});


describe('features/popup-menu - integration', function() {

  const imageUrl = `data:image/svg+xml;utf8,${
    encodeURIComponent(`
      <svg width="300" height="300" xmlns="http://www.w3.org/2000/svg">
        <rect width="300" height="300" style="fill: green" />
      </svg>
    `)
  }`;

  this.timeout(5000);


  beforeEach(bootstrapDiagram({
    modules: [
      popupMenuModule
    ]
  }));


  it('should render complex', inject(function(popupMenu) {

    // given
    const headerEntries = entrySet([
      { id: '_1', label: '|A|' },
      { id: '_1.1', label: '|A|', imageUrl },
      { id: '_2', imageUrl, title: 'Toggle foo' },
      { id: '_3', className: 'bpmn-icon-sun' }
    ]);

    const iconGroup = {
      id: '_icons',
      name: 'Icon Group'
    };

    const entries = entrySet([
      { id: '_4', label: 'Label (click)', action: {
        click(...args) {
          console.log('CLICK', ...args);
        }
      } },
      { id: '_4.1', label: 'Label (drag)', action: {
        dragstart(...args) {
          console.log('DRAG START', ...args);
        }
      } },
      { id: '_4.2', label: 'Label (click + drag)', action: {
        dragstart(...args) {
          console.log('DRAG START', ...args);
        },
        click(...args) {
          console.log('CLICK', ...args);
        }
      } },
      { id: '_5', imageUrl, title: 'Just image' },
      { id: '_6', imageUrl, label: 'Image and label' },
      { id: '_7', label: 'with description', description: 'I DESCRIBE IT' },
      { id: '_7.1', label: 'with long title and description, you cannot believe what happened next', description: 'A very long description, you cannot believe what happened next' },
      { id: '_7.2', label: 'with long title and description, you cannot believe what happened next', description: 'A very long description, you cannot believe what happened next', documentationRef: 'http://localhost' },
      { id: '_8', imageUrl, label: 'with image + description', description: 'I DESCRIBE more stuff' },
      { id: '_9', imageUrl, label: 'WITH DOC REF', documentationRef: 'http://localhost' },
      { id: '_10', imageUrl, label: 'FOO', description: 'WITH DOC REF', documentationRef: 'http://localhost' },
      { id: '_11', className: 'bpmn-icon-sun', label: 'FONT ICON + description', description: 'WITH DOC REF', group: iconGroup },
      { id: '_11.1', className: 'bpmn-icon-sun', label: 'FONT ICON', group: iconGroup },
      { id: '_11.2', className: 'bpmn-icon-sun', title: 'icon only', group: iconGroup },
      { id: '_12', className: 'bpmn-icon-sun', title: 'icon only', group: {
        id: '_super long',
        name: 'Extremely super long group incredible!'
      } },
      { id: '_13', group: { id: '_other', name: 'Other' }, label: '13' },
      { id: '_14', group: { id: '_other', name: 'Other' }, label: '14' },
      { id: '_15', group: { id: '_other', name: 'Other' }, label: '15' },
      { id: '_16', group: { id: '_other', name: 'Other' }, label: '16' },
      { id: '_17', group: { id: '_other', name: 'Other' }, label: '17' },
      { id: '_18', group: { id: '_other', name: 'Other' }, label: '18' },
      { id: '_19', group: { id: '_other', name: 'Other' }, label: '19' }
    ]);

    const provider = new Provider(entries, headerEntries);

    // when
    popupMenu.registerProvider('complex', provider);

    // then
    popupMenu.open({}, 'complex', {
      x: 100, y: 200
    }, {
      width: 250,
      title: 'Popup menu with super long title'
    });

  }));


  // accessibility playground
  //
  // add `.only` to this test and run `npm run dev` to open a rich popup menu
  // for manual inspection (DevTools > Accessibility pane and/or a screen
  // reader). Covers the #1056 rework:
  //
  //   - entries are role="option", named from their visible label
  //   - hovering an entry reveals the mouse-only (aria-hidden) docs icon
  //   - the actionable "Open entry documentation" link sits in the footer and
  //     reflects the active entry (keyboard/AT reachable via Tab)
  //   - > 5 entries render a search field (role="combobox") driving the list
  //     (role="listbox") via aria-activedescendant
  it('should render accessibility playground', inject(function(popupMenu) {

    // given
    const tasksGroup = { id: 'tasks', name: 'Tasks' };
    const gatewaysGroup = { id: 'gateways', name: 'Gateways' };

    const entries = entrySet([
      { id: 'task', label: 'Task', group: tasksGroup, className: 'bpmn-icon-task',
        documentationRef: 'https://docs.camunda.io/docs/components/modeler/bpmn/tasks/' },
      { id: 'service-task', label: 'Service Task', group: tasksGroup, className: 'bpmn-icon-service',
        description: 'Invokes a service, e.g. a REST endpoint',
        documentationRef: 'https://docs.camunda.io/docs/components/modeler/bpmn/service-tasks/' },
      { id: 'user-task', label: 'User Task', group: tasksGroup, className: 'bpmn-icon-user',
        documentationRef: 'https://docs.camunda.io/docs/components/modeler/bpmn/user-tasks/' },
      { id: 'script-task', label: 'Script Task', group: tasksGroup, className: 'bpmn-icon-script' },
      { id: 'send-task', label: 'Send Task', group: tasksGroup, className: 'bpmn-icon-send' },
      { id: 'exclusive-gateway', label: 'Exclusive Gateway', group: gatewaysGroup, className: 'bpmn-icon-gateway-xor',
        documentationRef: 'https://docs.camunda.io/docs/components/modeler/bpmn/exclusive-gateways/' },
      { id: 'parallel-gateway', label: 'Parallel Gateway', group: gatewaysGroup, className: 'bpmn-icon-gateway-parallel' }
    ]);

    const provider = new Provider(entries);

    // when
    popupMenu.registerProvider('a11y-playground', provider);

    // then
    // searchable variant (combobox + listbox); to inspect the non-searchable
    // listbox variant, drop `search: true` (or pass < 6 entries)
    popupMenu.open({}, 'a11y-playground', {
      x: 100, y: 100
    }, {
      width: 250,
      search: true,
      title: 'Append element'
    });

  }));

});


// helpers /////////////

/**
 * Run `fn` while preact flushes re-renders synchronously.
 *
 * Emulates a real (user) click, where the micro-task scheduled re-render runs
 * _between_ event listeners, i.e. before the event finishes propagating. A
 * synthetic `dispatchEvent` cannot reproduce this on its own, as it keeps the
 * call stack busy and thus defers the re-render past the whole event.
 *
 * @param {() => void} fn
 */
function withSyncRendering(fn) {
  const previous = options.debounceRendering;
  options.debounceRendering = cb => cb();

  try {
    fn();
  } finally {
    options.debounceRendering = previous;
  }
}

function Provider(entries, headerEntries) {
  this.getPopupMenuEntries = isFunction(entries)
    ? entries
    : function() {
      return entries || {};
    };

  if (headerEntries) {
    this.getPopupMenuHeaderEntries = isFunction(headerEntries)
      ? headerEntries
      : function() {
        return headerEntries;
      };
  }
}

function queryEntry(id) {
  return queryPopup('[data-id="' + id + '"]');
}

function queryPopup(selector, q = domQuery) {
  var container = getPopupContainer();

  if (selector) {
    expect(container).to.exist;

    return q(selector, container);
  }

  return container;
}

function queryPopupAll(selector) {
  return queryPopup(selector, domQueryAll);
}

function getPopupContainer() {
  return getDiagramJS().invoke(function(popupMenu) {
    const current = popupMenu._current;

    expect(current, 'expect popupMenu to be open').to.exist;

    return current.container;
  });
}

function getGroup(groupName) {
  return domQuery('[data-group="' + groupName + '"]', getPopupContainer());
}

function getEntryLabel(entry) {
  return entry.querySelector('.djs-popup-label').textContent;
}

/**
 * Return labels for currently open popup menu entries.
 *
 * @return {Promise<string[]>} entryLabels
 */
function queryEntryLabels() {
  return waitFor(() => {
    return queryPopupAll('.entry');
  }).then(entries => {
    return map(entries, getEntryLabel);
  });
}

/**
 * @param {string[]} expectedEntryLabels
 */
async function expectEntries(expectedEntryLabels) {

  const entryLabels = await queryEntryLabels();

  expect(entryLabels, 'entry labels').to.eql(expectedEntryLabels);
}

/**
 * @param {string} expectedSelectedEntryLabel
 */
async function expectSelected(expectedSelectedEntryLabel) {

  return waitFor(() => {
    const selectedEntry = queryPopup('.entry.selected');

    expect(selectedEntry).to.exist;

    return selectedEntry;
  }).then(selectedEntry => {

    expect(getEntryLabel(selectedEntry), 'selected entry').to.eql(expectedSelectedEntryLabel);
  });
}

/**
 * @param {string} key
 *
 * @return {KeyboardEvent}
 */
function keyUp(key) {
  return new KeyboardEvent('keyup', { key, bubbles: true });
}

/**
 * @param {string} key
 *
 * @return {KeyboardEvent}
 */
function keyDown(key) {
  return new KeyboardEvent('keydown', { key, bubbles: true });
}

/**
 * @return {MouseEvent}
 */
function mouseMove() {
  return new MouseEvent('mousemove', { bubbles: true });
}

/**
 * Spy on the scroll-into-view mechanism used by the popup menu list.
 *
 * @return {import('sinon').SinonSpy}
 */
function spyScrollIntoView() {
  var proto = window.HTMLElement.prototype;

  var method = typeof proto.scrollIntoViewIfNeeded === 'function'
    ? 'scrollIntoViewIfNeeded'
    : 'scrollIntoView';

  return spy(proto, method);
}

/**
 * @param {string} value
 */
function triggerSearch(value) {

  return act(() => {
    var searchInput = queryPopup('.djs-popup-search input');

    expect(searchInput, 'search exists').to.exist;

    searchInput.value = value;
    searchInput.dispatchEvent(keyUp('ArrowRight'));
  });
}
