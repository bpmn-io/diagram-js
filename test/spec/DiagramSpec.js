import { expect } from 'chai';

import { Injector } from 'didi';

import Diagram from '../../lib/Diagram.js';
import EventBus from '../../lib/core/EventBus.js';


describe('Diagram', function() {

  var container;

  beforeEach(function() {
    container = document.createElement('div');
    document.body.appendChild(container);
  });

  afterEach(function() {
    container.parentNode.removeChild(container);
  });


  describe('runtime', function() {

    it('should bootstrap', function() {

      new Diagram({
        canvas: {
          container: container,
          width: 700,
          height: 500
        }
      });
    });


    it('should expose services during eager initialization', function() {

      // given
      var diagram = Object.create(Diagram.prototype);
      var lifecycle = [];

      function Listener(diagram) {
        var eventBus = diagram.get('eventBus');

        diagram.invoke([ 'eventBus', function(injectedEventBus) {
          expect(injectedEventBus).to.equal(eventBus);
        } ]);

        eventBus.on('diagram.init', function() {
          lifecycle.push('diagram.init');
        });

        lifecycle.push('listener.initialized');
      }

      // when
      Diagram.call(diagram, {
        canvas: {
          container: container
        },
        modules: [
          {
            __init__: [
              'listener',
              function() {
                lifecycle.push('modules.initialized');
              }
            ],
            diagram: [ 'value', diagram ],
            listener: [ 'type', Listener ]
          }
        ]
      });

      // then
      expect(lifecycle).to.eql([
        'listener.initialized',
        'modules.initialized',
        'diagram.init'
      ]);
    });


    it('should leave supplied injector initialization to the caller', function() {

      // given
      var initialized = false;
      var injector = new Injector([
        {
          __init__: [
            function() {
              initialized = true;
            }
          ],
          eventBus: [ 'type', EventBus ]
        }
      ]);

      // when
      var diagram = new Diagram({}, injector);

      // then
      expect(initialized).to.be.false;
      expect(diagram.get('eventBus')).to.equal(injector.get('eventBus'));

      // when
      injector.init();

      // then
      expect(initialized).to.be.true;
    });


    it('should offer #destroy method', function() {

      // when
      var diagram = new Diagram({
        canvas: {
          container: container,
          width: 700,
          height: 500
        }
      });

      // then
      expect(diagram.destroy).to.be.an('function');
    });


    it('should throw inspectable errors', function() {

      expect(function() {
        new Diagram({
          modules: {
            __init__: [
              function(foo) {}
            ]
          }
        });
      }).to.throw(/No provider for "foo"!/);
    });


    describe('should expose diagram services', function() {


      it('via #get', function() {

        // when
        var diagram = new Diagram({
          canvas: {
            container: container,
            width: 700,
            height: 500
          }
        });

        // then
        expect(diagram.get('canvas')).to.be.an('object');
      });


      it('via #get / non-existing service', function() {

        // when
        var diagram = new Diagram({
          canvas: {
            container: container,
            width: 700,
            height: 500
          }
        });

        // then
        expect(function() {
          diagram.get('foobar');
        }).to.throw('No provider for "foobar"! (Resolving: foobar)');
      });


      it('via #get / non-existing optional service', function() {

        // when
        var diagram = new Diagram({
          canvas: {
            container: container,
            width: 700,
            height: 500
          }
        });

        // then
        expect(diagram.get('foobar', false)).to.be.undefined;
      });


      it('via #invoke', function() {

        // when
        var diagram = new Diagram({
          canvas: {
            container: container,
            width: 700,
            height: 500
          }
        });

        diagram.invoke([ 'canvas', function(canvas) {
          canvas.addShape({ id: 's1', x: 10, y: 10, width: 30, height: 30 });
          canvas.addShape({ id: 's2', x: 100, y: 100, width: 30, height: 30 });

          canvas.addConnection({ id: 'c1', waypoints: [ { x: 25, y: 25 }, { x: 115, y: 115 } ] });
        } ]);
      });

    });

  });

});
