import Diagram from '../Diagram.js';

import EventBus from './EventBus.js';

import type {
  Injector,
  ModuleDeclaration
} from './Types.js';

const module: ModuleDeclaration = {
  __init__: [ 'foo' ],
  foo: [ 'type', class Foo {} ]
};

const diagram = new Diagram({
  modules: [ module ]
});

const injector = diagram.get<Injector>('injector');

injector.get<EventBus>('eventBus');
