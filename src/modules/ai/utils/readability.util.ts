/**
 * Readability Metrics Calculator
 * Implements various readability formulas
 */

export interface TextStatistics {
  sentences: number;
  words: number;
  syllables: number;
  complexWords: number;
  characters: number;
  paragraphs: number;
}

export class ReadabilityCalculator {
  /**
   * Count sentences in text
   */
  static countSentences(text: string): number {
    // Match sentence-ending punctuation
    const sentences = text.match(/[.!?]+/g);
    return sentences ? sentences.length : 1;
  }

  /**
   * Count words in text
   */
  static countWords(text: string): number {
    const words = text.trim().split(/\s+/);
    return words.filter((word) => word.length > 0).length;
  }

  /**
   * Count syllables in a word
   */
  static countSyllables(word: string): number {
    word = word.toLowerCase().replace(/[^a-z]/g, '');
    if (word.length <= 3) return 1;

    // Remove silent 'e' at the end
    word = word.replace(/e$/, '');

    // Count vowel groups
    const vowelGroups = word.match(/[aeiouy]+/g);
    let count = vowelGroups ? vowelGroups.length : 0;

    // Minimum 1 syllable per word
    return count || 1;
  }

  /**
   * Count total syllables in text
   */
  static countTotalSyllables(text: string): number {
    const words = text.split(/\s+/);
    return words.reduce((total, word) => {
      return total + this.countSyllables(word);
    }, 0);
  }

  /**
   * Count complex words (3+ syllables)
   */
  static countComplexWords(text: string): number {
    const words = text.split(/\s+/);
    return words.filter((word) => this.countSyllables(word) >= 3).length;
  }

  /**
   * Count characters (excluding whitespace)
   */
  static countCharacters(text: string): number {
    return text.replace(/\s/g, '').length;
  }

  /**
   * Count paragraphs
   */
  static countParagraphs(text: string): number {
    const paragraphs = text.split(/\n\n+/);
    return paragraphs.filter((p) => p.trim().length > 0).length;
  }

  /**
   * Get complete text statistics
   */
  static getStatistics(text: string): TextStatistics {
    return {
      sentences: this.countSentences(text),
      words: this.countWords(text),
      syllables: this.countTotalSyllables(text),
      complexWords: this.countComplexWords(text),
      characters: this.countCharacters(text),
      paragraphs: this.countParagraphs(text),
    };
  }

  /**
   * Flesch Reading Ease Score (0-100, higher = easier)
   * Formula: 206.835 - 1.015(words/sentences) - 84.6(syllables/words)
   */
  static calculateFleschReadingEase(stats: TextStatistics): number {
    if (stats.sentences === 0 || stats.words === 0) return 0;

    const wordsPerSentence = stats.words / stats.sentences;
    const syllablesPerWord = stats.syllables / stats.words;

    const score = 206.835 - 1.015 * wordsPerSentence - 84.6 * syllablesPerWord;

    // Clamp between 0 and 100
    return Math.max(0, Math.min(100, score));
  }

  /**
   * Flesch-Kincaid Grade Level
   * Formula: 0.39(words/sentences) + 11.8(syllables/words) - 15.59
   */
  static calculateFleschKincaidGrade(stats: TextStatistics): number {
    if (stats.sentences === 0 || stats.words === 0) return 0;

    const wordsPerSentence = stats.words / stats.sentences;
    const syllablesPerWord = stats.syllables / stats.words;

    const grade = 0.39 * wordsPerSentence + 11.8 * syllablesPerWord - 15.59;

    return Math.max(0, grade);
  }

  /**
   * SMOG Index (Simple Measure of Gobbledygook)
   * Formula: 1.0430 * sqrt(complexWords * 30/sentences) + 3.1291
   */
  static calculateSMOGIndex(stats: TextStatistics): number {
    if (stats.sentences === 0) return 0;

    const smog =
      1.043 * Math.sqrt((stats.complexWords * 30) / stats.sentences) + 3.1291;

    return Math.max(0, smog);
  }

  /**
   * Coleman-Liau Index
   * Formula: 0.0588L - 0.296S - 15.8
   * L = average letters per 100 words
   * S = average sentences per 100 words
   */
  static calculateColemanLiauIndex(stats: TextStatistics): number {
    if (stats.words === 0) return 0;

    const L = (stats.characters / stats.words) * 100;
    const S = (stats.sentences / stats.words) * 100;

    const index = 0.0588 * L - 0.296 * S - 15.8;

    return Math.max(0, index);
  }

  /**
   * Automated Readability Index (ARI)
   * Formula: 4.71(characters/words) + 0.5(words/sentences) - 21.43
   */
  static calculateAutomatedReadabilityIndex(stats: TextStatistics): number {
    if (stats.words === 0 || stats.sentences === 0) return 0;

    const charactersPerWord = stats.characters / stats.words;
    const wordsPerSentence = stats.words / stats.sentences;

    const ari = 4.71 * charactersPerWord + 0.5 * wordsPerSentence - 21.43;

    return Math.max(0, ari);
  }

  /**
   * Calculate all readability metrics
   */
  static calculateAll(text: string) {
    const stats = this.getStatistics(text);

    return {
      fleschReadingEase: this.calculateFleschReadingEase(stats),
      fleschKincaidGrade: this.calculateFleschKincaidGrade(stats),
      smogIndex: this.calculateSMOGIndex(stats),
      colemanLiauIndex: this.calculateColemanLiauIndex(stats),
      automatedReadabilityIndex:
        this.calculateAutomatedReadabilityIndex(stats),
      averageWordsPerSentence: stats.words / (stats.sentences || 1),
      averageSyllablesPerWord: stats.syllables / (stats.words || 1),
      complexWordPercentage: (stats.complexWords / (stats.words || 1)) * 100,
    };
  }

  /**
   * Get readability interpretation
   */
  static interpretFleschReadingEase(score: number): string {
    if (score >= 90) return 'Very Easy (5th grade)';
    if (score >= 80) return 'Easy (6th grade)';
    if (score >= 70) return 'Fairly Easy (7th grade)';
    if (score >= 60) return 'Standard (8th-9th grade)';
    if (score >= 50) return 'Fairly Difficult (10th-12th grade)';
    if (score >= 30) return 'Difficult (College)';
    return 'Very Difficult (College graduate)';
  }
}
