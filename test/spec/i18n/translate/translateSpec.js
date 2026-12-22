import { expect } from 'chai';

import {
  bootstrapDiagram,
  inject
} from 'test/TestHelper';

import translateModule from 'lib/i18n/translate';
import customTranslateModule from './custom-translate/index.js';


describe('i18n - translate', function() {

  describe('basics', function() {

    beforeEach(bootstrapDiagram({ modules: [ translateModule ] }));


    it('should provide translate helper', inject(function(translate) {
      expect(translate).to.be.a('function');
    }));


    it('should pass through', inject(function(translate) {
      expect(translate('FOO BAR')).to.eql('FOO BAR');
    }));


    it('should replace patterns', inject(function(translate) {
      expect(translate('FOO {bar}!', { bar: 'BAR' })).to.eql('FOO BAR!');
    }));


    it('should handle missing replacement', inject(function(translate) {
      expect(translate('FOO {bar}!')).to.eql('FOO {bar}!');
    }));


    it('should handle undefined replacement', inject(function(translate) {
      expect(translate('FOO {bar}!', { bar: undefined })).to.eql('FOO {bar}!');
    }));


    it('should handle null replacement', inject(function(translate) {
      expect(translate('FOO {bar}!', { bar: null })).to.eql('FOO {bar}!');
    }));


    it('should replace falsy values', inject(function(translate) {
      expect(translate('{count} results', { count: 0 })).to.eql('0 results');
      expect(translate('FOO {bar}!', { bar: '' })).to.eql('FOO !');
      expect(translate('FOO {bar}!', { bar: false })).to.eql('FOO false!');
    }));


    it('should NOT escape', inject(function(translate) {
      expect(translate('<div />')).to.eql('<div />');
    }));

  });


  describe('custom translate / override', function() {

    beforeEach(bootstrapDiagram({ modules: [ translateModule, customTranslateModule ] }));


    it('should override translate', inject(function(translate) {
      expect(translate('Remove')).to.eql('Eliminar');
    }));

  });

});