'use client';

import React, { useRef, useEffect, useState } from 'react';
import { 
  Bold, 
  Italic, 
  Underline, 
  List, 
  ListOrdered, 
  Quote, 
  Link, 
  Image,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Undo,
  Redo,
  Type,
  Palette,
  Code,
  Eye,
  Edit3,
  Sparkles,
  Table,
  TableProperties,
  Minus,
  Plus,
  Columns,
  Rows,
  Trash2,
  FileText,
  Terminal
} from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import AIContentDialog from './AIContentDialog';

const CustomEditor = ({ 
  data = '', 
  onChange, 
  placeholder = 'Start writing your blog post...',
  height = '400px',
  className = ''
}) => {
  const editorRef = useRef(null);
  const htmlSourceRef = useRef(null);
  const [isReady, setIsReady] = useState(false);
  const [viewMode, setViewMode] = useState('wysiwyg'); // 'wysiwyg' or 'html'
  const [htmlSource, setHtmlSource] = useState('');
  const [isAIDialogOpen, setIsAIDialogOpen] = useState(false);
  const [selectionState, setSelectionState] = useState({
    hasSelection: false,
    selectedText: '',
    currentFormat: {},
    isInList: false,
    listType: null,
    isInHeading: false,
    headingLevel: null,
    isInTable: false
  });

  useEffect(() => {
    if (editorRef.current && !isReady) {
      const initialContent = data || `<p>${placeholder}</p>`;
      editorRef.current.innerHTML = initialContent;
      setHtmlSource(initialContent);
      setIsReady(true);

      // Add selection change listener
      const handleSelectionChange = () => {
        updateSelectionState();
      };

      document.addEventListener('selectionchange', handleSelectionChange);
      editorRef.current.addEventListener('mouseup', handleSelectionChange);
      editorRef.current.addEventListener('keyup', handleSelectionChange);

      return () => {
        document.removeEventListener('selectionchange', handleSelectionChange);
        if (editorRef.current) {
          editorRef.current.removeEventListener('mouseup', handleSelectionChange);
          editorRef.current.removeEventListener('keyup', handleSelectionChange);
        }
      };
    }
  }, [data, placeholder, isReady, viewMode]);

  // Update HTML source when data prop changes
  useEffect(() => {
    if (isReady && data !== htmlSource) {
      setHtmlSource(data || '');
      if (editorRef.current) {
        editorRef.current.innerHTML = data || '';
      }
    }
  }, [data, isReady, htmlSource]);

  const handleInput = () => {
    if (editorRef.current && onChange) {
      const content = editorRef.current.innerHTML;
      setHtmlSource(content);
      onChange(content);
    }
    updateSelectionState();
  };

  const updateSelectionState = () => {
    if (!editorRef.current || viewMode !== 'wysiwyg') return;

    const selection = window.getSelection();
    const hasSelection = selection.rangeCount > 0 && !selection.isCollapsed;
    const selectedText = hasSelection ? selection.toString() : '';

    // Get current formatting
    const currentFormat = {
      bold: document.queryCommandState('bold'),
      italic: document.queryCommandState('italic'),
      underline: document.queryCommandState('underline'),
      strikethrough: document.queryCommandState('strikeThrough')
    };

    // Check if selection is in a list
    let isInList = false;
    let listType = null;
    let isInHeading = false;
    let headingLevel = null;
    let isInTable = false;

    if (hasSelection && selection.rangeCount > 0) {
      const range = selection.getRangeAt(0);
      const container = range.commonAncestorContainer;
      let element = container.nodeType === Node.TEXT_NODE ? container.parentElement : container;

      // Check for lists
      while (element && element !== editorRef.current) {
        if (element.tagName === 'UL') {
          isInList = true;
          listType = 'unordered';
          break;
        } else if (element.tagName === 'OL') {
          isInList = true;
          listType = 'ordered';
          break;
        }
        element = element.parentElement;
      }

      // Check for headings
      element = container.nodeType === Node.TEXT_NODE ? container.parentElement : container;
      while (element && element !== editorRef.current) {
        if (element.tagName && element.tagName.match(/^H[1-6]$/)) {
          isInHeading = true;
          headingLevel = parseInt(element.tagName.charAt(1));
          break;
        }
        element = element.parentElement;
      }

      // Check for tables
      element = container.nodeType === Node.TEXT_NODE ? container.parentElement : container;
      while (element && element !== editorRef.current) {
        if (element.tagName === 'TABLE' || element.tagName === 'TD' || element.tagName === 'TH' || element.tagName === 'TR') {
          isInTable = true;
          break;
        }
        element = element.parentElement;
      }
    }

    setSelectionState({
      hasSelection,
      selectedText,
      currentFormat,
      isInList,
      listType,
      isInHeading,
      headingLevel,
      isInTable
    });
  };

  const handleHtmlSourceChange = (event) => {
    const content = event.target.value;
    setHtmlSource(content);
    if (onChange) {
      onChange(content);
    }
  };

  const toggleViewMode = () => {
    if (viewMode === 'wysiwyg') {
      // Switching to HTML view - get current content from WYSIWYG editor
      if (editorRef.current) {
        const content = editorRef.current.innerHTML;
        setHtmlSource(content);
        // Update the parent component with current content
        if (onChange) {
          onChange(content);
        }
      }
      setViewMode('html');
    } else {
      // Switching to WYSIWYG view - update editor with HTML source
      if (htmlSourceRef.current) {
        const htmlContent = htmlSourceRef.current.value;
        
        // Use setTimeout to ensure DOM update happens after state change
        setTimeout(() => {
          if (editorRef.current) {
            editorRef.current.innerHTML = htmlContent;
            // Focus the editor and place cursor at the end
            editorRef.current.focus();
            // Move cursor to end of content
            const range = document.createRange();
            const sel = window.getSelection();
            range.selectNodeContents(editorRef.current);
            range.collapse(false);
            sel.removeAllRanges();
            sel.addRange(range);
          }
        }, 0);
        
        // Update the parent component with HTML content
        if (onChange) {
          onChange(htmlContent);
        }
      }
      setViewMode('wysiwyg');
    }
  };

  const handleAIContentInsert = (content) => {
    // Always insert as HTML source for better control
    const currentHtmlContent = viewMode === 'html' 
      ? (htmlSourceRef.current?.value || htmlSource)
      : (editorRef.current?.innerHTML || htmlSource);
    
    const newContent = currentHtmlContent + content;
    
    // Update HTML source state
    setHtmlSource(newContent);
    
    // Update the appropriate editor
    if (viewMode === 'wysiwyg' && editorRef.current) {
      // Update WYSIWYG editor with new HTML
      editorRef.current.innerHTML = newContent;
    } else if (viewMode === 'html' && htmlSourceRef.current) {
      // Update HTML textarea with new content
      htmlSourceRef.current.value = newContent;
    }
    
    // Notify parent component
    if (onChange) {
      onChange(newContent);
    }
    
    // Update selection state if in WYSIWYG mode
    if (viewMode === 'wysiwyg') {
      setTimeout(updateSelectionState, 10);
    }
  };

  const execCommand = (command, value = null) => {
    if (viewMode === 'html') return; // Don't execute commands in HTML mode
    
    document.execCommand(command, false, value);
    editorRef.current?.focus();
    handleInput();
    // Update selection state after command execution
    setTimeout(updateSelectionState, 10);
  };

  // Enhanced formatting functions
  const formatSelection = (format) => {
    if (!selectionState.hasSelection) return;
    
    switch (format) {
      case 'bold':
      case 'italic':
      case 'underline':
      case 'strikethrough':
        execCommand(format);
        break;
      default:
        break;
    }
  };

  const convertToHeading = (level) => {
    if (!selectionState.hasSelection) return;
    
    const headingTag = `h${level}`;
    execCommand('formatBlock', headingTag);
  };

  const convertToParagraph = () => {
    if (!selectionState.hasSelection) return;
    execCommand('formatBlock', 'p');
  };

  const convertToList = (type) => {
    if (!selectionState.hasSelection) return;
    
    if (type === 'unordered') {
      execCommand('insertUnorderedList');
    } else if (type === 'ordered') {
      execCommand('insertOrderedList');
    }
  };

  const removeFormat = () => {
    if (!selectionState.hasSelection) return;
    execCommand('removeFormat');
  };

  const insertLink = () => {
    const url = prompt('Enter URL:');
    if (url) {
      execCommand('createLink', url);
    }
  };

  const insertImage = () => {
    const url = prompt('Enter image URL:');
    if (url) {
      execCommand('insertImage', url);
    }
  };

  const changeFontSize = (size) => {
    execCommand('fontSize', '7'); // Create a font size element
    const elements = editorRef.current?.querySelectorAll('font[size="7"]');
    elements?.forEach(el => {
      el.removeAttribute('size');
      el.style.fontSize = size;
    });
  };

  const changeTextColor = (color) => {
    execCommand('foreColor', color);
  };

  const changeBackgroundColor = (color) => {
    execCommand('backColor', color);
  };

  const insertTable = (rows = 2, cols = 2) => {
    const tableHTML = `
      <table style="border-collapse: collapse; width: 100%; margin: 10px 0; border: 1px solid #d1d5db;">
        <thead>
          <tr>
            ${Array(cols).fill(0).map((_, i) => 
              `<th style="border: 1px solid #d1d5db; padding: 8px; background-color: #f9fafb; font-weight: 600;">Header ${i + 1}</th>`
            ).join('')}
          </tr>
        </thead>
        <tbody>
          ${Array(rows).fill(0).map((_, rowIndex) => 
            `<tr>
              ${Array(cols).fill(0).map((_, colIndex) => 
                `<td style="border: 1px solid #d1d5db; padding: 8px;">Cell ${rowIndex + 1}-${colIndex + 1}</td>`
              ).join('')}
            </tr>`
          ).join('')}
        </tbody>
      </table>
    `;
    execCommand('insertHTML', tableHTML);
  };

  const addTableRow = () => {
    const selection = window.getSelection();
    if (selection.rangeCount > 0) {
      const range = selection.getRangeAt(0);
      let tableRow = range.commonAncestorContainer;
      
      // Find the table row
      while (tableRow && tableRow.nodeType !== Node.ELEMENT_NODE) {
        tableRow = tableRow.parentNode;
      }
      while (tableRow && tableRow.tagName !== 'TR') {
        tableRow = tableRow.parentNode;
      }
      
      if (tableRow && tableRow.tagName === 'TR') {
        const table = tableRow.closest('table');
        const cellCount = tableRow.cells.length;
        const newRowHTML = `
          <tr>
            ${Array(cellCount).fill(0).map((_, i) => 
              `<td style="border: 1px solid #d1d5db; padding: 8px;">New Cell ${i + 1}</td>`
            ).join('')}
          </tr>
        `;
        
        // Insert new row after current row
        tableRow.insertAdjacentHTML('afterend', newRowHTML);
        handleInput();
      }
    }
  };

  const addTableColumn = () => {
    const selection = window.getSelection();
    if (selection.rangeCount > 0) {
      const range = selection.getRangeAt(0);
      let tableCell = range.commonAncestorContainer;
      
      // Find the table cell
      while (tableCell && tableCell.nodeType !== Node.ELEMENT_NODE) {
        tableCell = tableCell.parentNode;
      }
      while (tableCell && tableCell.tagName !== 'TD' && tableCell.tagName !== 'TH') {
        tableCell = tableCell.parentNode;
      }
      
      if (tableCell && (tableCell.tagName === 'TD' || tableCell.tagName === 'TH')) {
        const table = tableCell.closest('table');
        const cellIndex = Array.from(tableCell.parentNode.children).indexOf(tableCell);
        
        // Add column to all rows
        Array.from(table.rows).forEach((row, rowIndex) => {
          const cellTag = rowIndex === 0 ? 'th' : 'td';
          const cellContent = rowIndex === 0 ? `Header ${cellIndex + 1}` : `Cell ${rowIndex}-${cellIndex + 1}`;
          const newCell = document.createElement(cellTag);
          newCell.style.border = '1px solid #d1d5db';
          newCell.style.padding = '8px';
          newCell.innerHTML = cellContent;
          
          if (rowIndex === 0) {
            newCell.style.backgroundColor = '#f9fafb';
            newCell.style.fontWeight = '600';
          }
          
          row.insertBefore(newCell, row.children[cellIndex + 1] || null);
        });
        
        handleInput();
      }
    }
  };

  const deleteTableRow = () => {
    const selection = window.getSelection();
    if (selection.rangeCount > 0) {
      const range = selection.getRangeAt(0);
      let tableRow = range.commonAncestorContainer;
      
      // Find the table row
      while (tableRow && tableRow.nodeType !== Node.ELEMENT_NODE) {
        tableRow = tableRow.parentNode;
      }
      while (tableRow && tableRow.tagName !== 'TR') {
        tableRow = tableRow.parentNode;
      }
      
      if (tableRow && tableRow.tagName === 'TR') {
        const table = tableRow.closest('table');
        if (table.rows.length > 1) {
          tableRow.remove();
          handleInput();
        }
      }
    }
  };

  const deleteTableColumn = () => {
    const selection = window.getSelection();
    if (selection.rangeCount > 0) {
      const range = selection.getRangeAt(0);
      let tableCell = range.commonAncestorContainer;
      
      // Find the table cell
      while (tableCell && tableCell.nodeType !== Node.ELEMENT_NODE) {
        tableCell = tableCell.parentNode;
      }
      while (tableCell && tableCell.tagName !== 'TD' && tableCell.tagName !== 'TH') {
        tableCell = tableCell.parentNode;
      }
      
      if (tableCell && (tableCell.tagName === 'TD' || tableCell.tagName === 'TH')) {
        const table = tableCell.closest('table');
        const cellIndex = Array.from(tableCell.parentNode.children).indexOf(tableCell);
        
        if (table.rows[0].cells.length > 1) {
          // Delete column from all rows
          Array.from(table.rows).forEach(row => {
            if (row.children[cellIndex]) {
              row.children[cellIndex].remove();
            }
          });
          handleInput();
        }
      }
    }
  };

  const deleteTable = () => {
    const selection = window.getSelection();
    if (selection.rangeCount > 0) {
      const range = selection.getRangeAt(0);
      let table = range.commonAncestorContainer;
      
      // Find the table
      while (table && table.nodeType !== Node.ELEMENT_NODE) {
        table = table.parentNode;
      }
      while (table && table.tagName !== 'TABLE') {
        table = table.parentNode;
      }
      
      if (table && table.tagName === 'TABLE') {
        table.remove();
        handleInput();
      }
    }
  };

  const insertCodeBlock = () => {
    const codeHTML = `<pre style="background-color: #f4f4f4; padding: 10px; border-radius: 4px; overflow-x: auto;"><code>Your code here</code></pre>`;
    execCommand('insertHTML', codeHTML);
  };

  const insertHorizontalRule = () => {
    execCommand('insertHorizontalRule');
  };

  const insertHeading = (level) => {
    const headingHTML = `<h${level}>Heading ${level}</h${level}>`;
    execCommand('insertHTML', headingHTML);
  };

  return (
    <div className={`w-full custom-editor-wrapper ${className}`}>
      {/* Toolbar */}
      <div className="w-full border border-gray-300 rounded-t-md bg-gray-50 p-2 flex flex-wrap gap-1">
        {/* Selection Indicator */}
        {selectionState.hasSelection && (
          <>
            <div className="flex items-center gap-2 px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs font-medium">
              <span>Selected: {selectionState.selectedText.length} characters</span>
              {selectionState.isInHeading && (
                <span className="bg-blue-200 px-1 rounded">H{selectionState.headingLevel}</span>
              )}
            {selectionState.isInList && (
              <span className="bg-blue-200 px-1 rounded">
                {selectionState.listType === 'unordered' ? '• List' : '1. List'}
              </span>
            )}
            {selectionState.isInTable && (
              <span className="bg-blue-200 px-1 rounded">📊 Table</span>
            )}
            </div>
            <div className="w-px h-6 bg-gray-300 mx-1" />
          </>
        )}
        {/* History */}
        <Button
          variant="outline"
          size="sm"
          onClick={() => execCommand('undo')}
          title="Undo"
          disabled={viewMode === 'html'}
        >
          <Undo className="h-4 w-4" />
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => execCommand('redo')}
          title="Redo"
          disabled={viewMode === 'html'}
        >
          <Redo className="h-4 w-4" />
        </Button>
        
        <div className="w-px h-6 bg-gray-300 mx-1" />
        
        {/* Text Formatting */}
        <Button
          variant={selectionState.currentFormat.bold ? "default" : "outline"}
          size="sm"
          onClick={() => formatSelection('bold')}
          title="Bold"
          disabled={viewMode === 'html' || !selectionState.hasSelection}
        >
          <Bold className="h-4 w-4" />
        </Button>
        <Button
          variant={selectionState.currentFormat.italic ? "default" : "outline"}
          size="sm"
          onClick={() => formatSelection('italic')}
          title="Italic"
          disabled={viewMode === 'html' || !selectionState.hasSelection}
        >
          <Italic className="h-4 w-4" />
        </Button>
        <Button
          variant={selectionState.currentFormat.underline ? "default" : "outline"}
          size="sm"
          onClick={() => formatSelection('underline')}
          title="Underline"
          disabled={viewMode === 'html' || !selectionState.hasSelection}
        >
          <Underline className="h-4 w-4" />
        </Button>
        
        <div className="w-px h-6 bg-gray-300 mx-1" />
        
        {/* Headings */}
        <select
          className="px-2 py-1 text-sm border border-gray-300 rounded bg-white disabled:bg-gray-100 disabled:cursor-not-allowed"
          onChange={(e) => {
            if (e.target.value === 'p') {
              convertToParagraph();
            } else if (e.target.value) {
              convertToHeading(e.target.value);
            }
            e.target.value = '';
          }}
          title={selectionState.hasSelection ? "Convert Selection to Heading" : "Insert Heading"}
          disabled={viewMode === 'html'}
          value={selectionState.isInHeading ? selectionState.headingLevel : ''}
        >
          <option value="">
            {selectionState.hasSelection 
              ? (selectionState.isInHeading ? `H${selectionState.headingLevel}` : 'Convert to...')
              : 'Heading'
            }
          </option>
          <option value="p">Paragraph</option>
          <option value="1">H1</option>
          <option value="2">H2</option>
          <option value="3">H3</option>
          <option value="4">H4</option>
          <option value="5">H5</option>
          <option value="6">H6</option>
        </select>
        
        {/* Font Size */}
        <select
          className="px-2 py-1 text-sm border border-gray-300 rounded bg-white disabled:bg-gray-100 disabled:cursor-not-allowed"
          onChange={(e) => {
            if (e.target.value) {
              changeFontSize(e.target.value);
              e.target.value = '';
            }
          }}
          title={selectionState.hasSelection ? "Change Font Size" : "Font Size"}
          disabled={viewMode === 'html' || !selectionState.hasSelection}
        >
          <option value="">
            {selectionState.hasSelection ? 'Size' : 'Size'}
          </option>
          <option value="12px">12px (Small)</option>
          <option value="14px">14px (Normal)</option>
          <option value="16px">16px (Medium)</option>
          <option value="18px">18px (Large)</option>
          <option value="20px">20px (XL)</option>
          <option value="24px">24px (XXL)</option>
          <option value="28px">28px (Huge)</option>
          <option value="32px">32px (Giant)</option>
        </select>
        
        <div className="w-px h-6 bg-gray-300 mx-1" />
        
        {/* Text Color */}
        <div className="flex items-center gap-1">
          <input
            type="color"
            className="w-6 h-6 border border-gray-300 rounded cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
            onChange={(e) => changeTextColor(e.target.value)}
            title={selectionState.hasSelection ? "Change Text Color" : "Text Color"}
            disabled={viewMode === 'html' || !selectionState.hasSelection}
          />
          <input
            type="color"
            className="w-6 h-6 border border-gray-300 rounded cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
            onChange={(e) => changeBackgroundColor(e.target.value)}
            title={selectionState.hasSelection ? "Change Background Color" : "Background Color"}
            disabled={viewMode === 'html' || !selectionState.hasSelection}
          />
        </div>
        
        <div className="w-px h-6 bg-gray-300 mx-1" />
        
        {/* Alignment */}
        <Button
          variant="outline"
          size="sm"
          onClick={() => execCommand('justifyLeft')}
          title="Align Left"
          disabled={viewMode === 'html'}
        >
          <AlignLeft className="h-4 w-4" />
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => execCommand('justifyCenter')}
          title="Align Center"
          disabled={viewMode === 'html'}
        >
          <AlignCenter className="h-4 w-4" />
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => execCommand('justifyRight')}
          title="Align Right"
          disabled={viewMode === 'html'}
        >
          <AlignRight className="h-4 w-4" />
        </Button>
        
        <div className="w-px h-6 bg-gray-300 mx-1" />
        
        {/* Lists */}
        <Button
          variant={selectionState.isInList && selectionState.listType === 'unordered' ? "default" : "outline"}
          size="sm"
          onClick={() => convertToList('unordered')}
          title={selectionState.hasSelection ? "Convert to Bullet List" : "Insert Bullet List"}
          disabled={viewMode === 'html' || !selectionState.hasSelection}
        >
          <List className="h-4 w-4" />
        </Button>
        <Button
          variant={selectionState.isInList && selectionState.listType === 'ordered' ? "default" : "outline"}
          size="sm"
          onClick={() => convertToList('ordered')}
          title={selectionState.hasSelection ? "Convert to Numbered List" : "Insert Numbered List"}
          disabled={viewMode === 'html' || !selectionState.hasSelection}
        >
          <ListOrdered className="h-4 w-4" />
        </Button>
        
        <div className="w-px h-6 bg-gray-300 mx-1" />
        
        {/* Special Elements */}
        <Button
          variant="outline"
          size="sm"
          onClick={() => execCommand('formatBlock', 'blockquote')}
          title="Convert to Quote"
          disabled={viewMode === 'html' || !selectionState.hasSelection}
        >
          <Quote className="h-4 w-4" />
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={insertLink}
          title="Insert Link"
          disabled={viewMode === 'html' || !selectionState.hasSelection}
        >
          <Link className="h-4 w-4" />
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={insertImage}
          title="Insert Image"
          disabled={viewMode === 'html'}
        >
          <Image className="h-4 w-4" />
        </Button>
        
        {/* Remove Format */}
        <Button
          variant="outline"
          size="sm"
          onClick={removeFormat}
          title="Remove All Formatting"
          disabled={viewMode === 'html' || !selectionState.hasSelection}
          className="text-red-600 border-red-300 hover:bg-red-50"
        >
          <Edit3 className="h-4 w-4" />
        </Button>
        
        <div className="w-px h-6 bg-gray-300 mx-1" />
        
        {/* Advanced Elements */}
        <Button
          variant="outline"
          size="sm"
          onClick={() => insertTable(2, 2)}
          title="Insert Table (2x2)"
          disabled={viewMode === 'html'}
        >
          <Table className="h-4 w-4" />
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={insertCodeBlock}
          title="Insert Code Block"
          disabled={viewMode === 'html'}
        >
          <Terminal className="h-4 w-4" />
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={insertHorizontalRule}
          title="Insert Horizontal Line"
          disabled={viewMode === 'html'}
        >
          <Minus className="h-4 w-4" />
        </Button>
        
        <div className="w-px h-6 bg-gray-300 mx-1" />
        
        {/* Table Controls - Show when in table */}
        {selectionState.isInTable && (
          <>
            <div className="flex items-center gap-1 px-2 py-1 bg-green-100 text-green-800 rounded text-xs font-medium">
              <Table className="h-3 w-3" />
              <span>Table Tools</span>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={addTableRow}
              title="Add Row"
              disabled={viewMode === 'html'}
              className="text-green-600 border-green-300 hover:bg-green-50"
            >
              <Plus className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={addTableColumn}
              title="Add Column"
              disabled={viewMode === 'html'}
              className="text-green-600 border-green-300 hover:bg-green-50"
            >
              <Plus className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={deleteTableRow}
              title="Delete Row"
              disabled={viewMode === 'html'}
              className="text-red-600 border-red-300 hover:bg-red-50"
            >
              <Minus className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={deleteTableColumn}
              title="Delete Column"
              disabled={viewMode === 'html'}
              className="text-red-600 border-red-300 hover:bg-red-50"
            >
              <Minus className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={deleteTable}
              title="Delete Table"
              disabled={viewMode === 'html'}
              className="text-red-600 border-red-300 hover:bg-red-50"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
            <div className="w-px h-6 bg-gray-300 mx-1" />
          </>
        )}
        
        {/* AI Content Generator */}
        <Button
          variant="outline"
          size="sm"
          onClick={() => setIsAIDialogOpen(true)}
          title="Generate AI Content"
          className="border-purple-300 text-purple-700 hover:bg-purple-50"
        >
          <Sparkles className="h-4 w-4 mr-1" />
          AI
        </Button>
        
        <div className="w-px h-6 bg-gray-300 mx-1" />
        
        {/* View Toggle */}
        <Button
          variant={viewMode === 'wysiwyg' ? 'default' : 'outline'}
          size="sm"
          onClick={toggleViewMode}
          title={viewMode === 'wysiwyg' ? 'Switch to HTML View' : 'Switch to Visual View'}
        >
          {viewMode === 'wysiwyg' ? (
            <>
              <Code className="h-4 w-4 mr-1" />
              HTML
            </>
          ) : (
            <>
              <Eye className="h-4 w-4 mr-1" />
              Visual
            </>
          )}
        </Button>
      </div>

      {/* Editor Content */}
      {viewMode === 'wysiwyg' ? (
        <div
          ref={editorRef}
          contentEditable
          className="w-full border border-t-0 border-gray-300 rounded-b-md p-4 focus:outline-none focus:ring-2 focus:ring-blue-500"
          style={{ minHeight: height }}
          onInput={handleInput}
          suppressContentEditableWarning={true}
        />
      ) : (
        <textarea
          ref={htmlSourceRef}
          value={htmlSource}
          onChange={handleHtmlSourceChange}
          className="w-full border border-t-0 border-gray-300 rounded-b-md p-4 focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm resize-none"
          style={{ minHeight: height }}
          placeholder="Enter HTML source code here..."
        />
      )}

      {/* AI Content Dialog */}
      <AIContentDialog
        isOpen={isAIDialogOpen}
        onClose={() => setIsAIDialogOpen(false)}
        onInsert={handleAIContentInsert}
        currentContent={viewMode === 'html' ? htmlSource : (editorRef.current?.innerHTML || htmlSource)}
      />

      <style jsx>{`
        .custom-editor-wrapper .custom-editor {
          font-family: inherit;
          line-height: 1.6;
        }
        
        .custom-editor-wrapper textarea {
          font-family: 'Courier New', 'Monaco', 'Menlo', monospace;
          line-height: 1.5;
          tab-size: 2;
        }
        
        .custom-editor-wrapper textarea:focus {
          outline: none;
          border-color: #3b82f6;
          box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.2);
        }
        
        .custom-editor-wrapper h1 {
          font-size: 2rem;
          font-weight: bold;
          margin: 1rem 0;
          color: #111827;
        }
        
        .custom-editor-wrapper h2 {
          font-size: 1.5rem;
          font-weight: bold;
          margin: 0.875rem 0;
          color: #111827;
        }
        
        .custom-editor-wrapper h3 {
          font-size: 1.25rem;
          font-weight: bold;
          margin: 0.75rem 0;
          color: #111827;
        }
        
        .custom-editor-wrapper h4 {
          font-size: 1.125rem;
          font-weight: bold;
          margin: 0.625rem 0;
          color: #111827;
        }
        
        .custom-editor-wrapper h5 {
          font-size: 1rem;
          font-weight: bold;
          margin: 0.5rem 0;
          color: #111827;
        }
        
        .custom-editor-wrapper h6 {
          font-size: 0.875rem;
          font-weight: bold;
          margin: 0.5rem 0;
          color: #111827;
        }
        
        .custom-editor-wrapper p {
          margin: 0.75rem 0;
          color: #374151;
        }
        
        .custom-editor-wrapper ul, .custom-editor-wrapper ol {
          margin: 0.75rem 0;
          padding-left: 1.5rem;
        }
        
        .custom-editor-wrapper li {
          margin: 0.25rem 0;
          color: #374151;
        }
        
        .custom-editor-wrapper blockquote {
          border-left: 4px solid #e5e7eb;
          padding-left: 1rem;
          margin: 1rem 0;
          font-style: italic;
          color: #6b7280;
          background-color: #f9fafb;
          padding: 1rem;
          border-radius: 0.25rem;
        }
        
        .custom-editor-wrapper a {
          color: #3b82f6;
          text-decoration: underline;
        }
        
        .custom-editor-wrapper a:hover {
          color: #2563eb;
        }
        
        .custom-editor-wrapper img {
          max-width: 100%;
          height: auto;
          border-radius: 0.375rem;
          margin: 0.5rem 0;
        }
        
        .custom-editor-wrapper table {
          border-collapse: collapse;
          width: 100%;
          margin: 1rem 0;
        }
        
        .custom-editor-wrapper th,
        .custom-editor-wrapper td {
          border: 1px solid #d1d5db;
          padding: 0.5rem;
          text-align: left;
        }
        
        .custom-editor-wrapper th {
          background-color: #f9fafb;
          font-weight: 600;
        }
        
        .custom-editor-wrapper pre {
          background-color: #f3f4f6;
          padding: 1rem;
          border-radius: 0.375rem;
          overflow-x: auto;
          margin: 1rem 0;
          font-family: 'Courier New', monospace;
        }
        
        .custom-editor-wrapper code {
          background-color: #f3f4f6;
          padding: 0.125rem 0.25rem;
          border-radius: 0.25rem;
          font-family: 'Courier New', monospace;
          font-size: 0.875rem;
        }
        
        .custom-editor-wrapper hr {
          border: none;
          height: 1px;
          background-color: #e5e7eb;
          margin: 2rem 0;
        }
      `}</style>
    </div>
  );
};

export default CustomEditor;
