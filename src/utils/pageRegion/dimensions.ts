/* eslint-disable import/no-extraneous-dependencies */
/**
 * @file /src/utils/pageRegion/Dimensions.ts
 * @name Dimensions
 * @description Utility functions for body dimensions.
 */

import { Node as PMNode } from '@tiptap/pm/model';
import { Editor } from '@tiptap/core';
import { PaperDimensions } from '../../types/paper';
import { getPaperDimensionsFromPageNode } from '../nodes/page/attributes/paperSize';
import { getHeaderFooterNodeHeight, getHeaderFooterNodeXMargins } from '../nodes/headerFooter/headerFooter';
import { HEADER_FOOTER_DEFAULT_ATTRIBUTES } from '../../constants/pageRegions';
import { getBodyNodeMargins } from '../nodes/body/body';
import { getPaginationExtensionOptions } from '../options';
import { mmToPx } from '../window';

/**
 * Calculates the dimensions in millimetres of a header or footer node based on its paper size.
 *
 * @param editor - The editor instance to get default margin config from.
 * @param pageNode - The page node containing the header or footer node.
 * @param headerFooterNode - The header or footer node to calculate the dimensions for.
 * @returns {PaperDimensions} The dimensions of the header or footer node.
 */
export const calculateHeaderFooterDimensions = (editor: Editor, pageNode: PMNode, headerFooterNode: PMNode): PaperDimensions => {
  const { width: pageWidth } = getPaperDimensionsFromPageNode(pageNode);
  const { defaultMarginConfig } = getPaginationExtensionOptions(editor);
  const headerFooterMargins = getHeaderFooterNodeXMargins(headerFooterNode);
  const { left, right } = headerFooterMargins ?? {
    left: defaultMarginConfig.left,
    right: defaultMarginConfig.right,
  };

  const width = pageWidth - (left + right);
  const height = getHeaderFooterNodeHeight(headerFooterNode) ?? HEADER_FOOTER_DEFAULT_ATTRIBUTES.height;
  return { width, height };
};

/**
 * Calculates the dimensions in pixels of a body node based on its paper size
 * and orientation.
 *
 * @param editor - The editor instance to get default margin config from.
 * @param pageNode - The page node containing the body node.
 * @param bodyNode - The body node to calculate the dimensions for.
 * @returns {PaperDimensions} The dimensions of the body node in pixels.
 */
export const calculateBodyDimensions = (editor: Editor, pageNode: PMNode, bodyNode: PMNode): PaperDimensions => {
  const { width: pageWidth, height: pageHeight } = getPaperDimensionsFromPageNode(pageNode);
  const { defaultMarginConfig } = getPaginationExtensionOptions(editor);
  const bodyMargins = getBodyNodeMargins(bodyNode);
  // console.log('bodyMargins:', bodyMargins);
  const {
    bottom, left, right, top,
  } = bodyMargins ?? defaultMarginConfig;

  // Calculate dimensions in mm first, then convert to px
  const widthMm = pageWidth - (left + right);
  const heightMm = pageHeight - (top + bottom);

  const width = mmToPx(widthMm);
  const height = mmToPx(heightMm);

  return { width, height };
};
