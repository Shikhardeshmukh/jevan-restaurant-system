import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

interface PrintSheetPortalProps {
  children: React.ReactNode;
}

/**
 * Isolates thermal receipt / KOT markup into a dedicated body-level portal
 * so browser printing outputs strictly one single receipt sheet without
 * printing the underlying multi-page POS UI or trailing blank pages.
 */
export const PrintSheetPortal: React.FC<PrintSheetPortalProps> = ({ children }) => {
  const [portalNode, setPortalNode] = useState<HTMLElement | null>(null);

  useEffect(() => {
    let node = document.getElementById('pos-print-portal');
    let createdByUs = false;

    if (!node) {
      node = document.createElement('div');
      node.id = 'pos-print-portal';
      document.body.appendChild(node);
      createdByUs = true;
    }

    document.body.classList.add('pos-printing');
    setPortalNode(node);

    return () => {
      document.body.classList.remove('pos-printing');
      if (createdByUs && node && node.parentNode) {
        node.parentNode.removeChild(node);
      }
    };
  }, []);

  if (!portalNode) return null;
  return createPortal(children, portalNode);
};
