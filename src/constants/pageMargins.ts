/**
 * @file /src/constants/pageMargins.ts
 * @name PageMargins
 * @description Constants for page margins in the editor.
 */

import { CommonMarginName, MarginConfig, XMarginConfig } from '../types/page';

/**
 * Common margin configurations for different margin sizes.
 */
export const commonMarginConfigs: Record<CommonMarginName, MarginConfig> = {
  basic: {
    top: 30, bottom: 25.4, right: 25.4, left: 25.4,
  },
  narrow: {
    top: 12.7,
    bottom: 12.7,
    right: 12.7,
    left: 12.7,
  },
  wide: {
    top: 35,
    bottom: 35,
    right: 40,
    left: 40,
  },
  'hancom-office': {
    top: 20, bottom: 15, right: 30, left: 30,
  },
  'legal-docu': {
    top: 45,
    bottom: 30,
    right: 20,
    left: 20,
  },
  'official-docu': {
    top: 15,
    bottom: 15,
    right: 20,
    left: 20,
  },
};

export const getMarginConfig = (configKey: CommonMarginName = 'basic'): MarginConfig => {
  const config = commonMarginConfigs[configKey];
  if (!config) {
    throw new Error(`Invalid margin config key: ${configKey}`);
  }
  return config;
};

/**
 * The common margin name for the default margin configuration.
 */
export const DEFAULT_PAGE_MARGIN_NAME: CommonMarginName = 'basic';

/**
 * Standard margins are 1 inch or 25.4mm on all sides.
 */
export const DEFAULT_PAGE_MARGIN_CONFIG: MarginConfig = getMarginConfig();

/**
 * Default x margin configuration.
 */
export const DEFAULT_X_MARGIN_CONFIG: XMarginConfig = {
  left: DEFAULT_PAGE_MARGIN_CONFIG.left,
  right: DEFAULT_PAGE_MARGIN_CONFIG.right,
};
