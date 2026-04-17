'use client';

import { useEffect, useRef, useState } from "react";

export default function TextEditor({ 
    value, 
    onChange, 
    placeholder = "Start writing your content...",
    height = "300px",
    className = ""
}) {
    const editorRef = useRef(null);
    const [loaded, setLoaded] = useState(false);
    const [editorId] = useState(() => `ckeditor-${Math.random().toString(36).substr(2, 9)}`);

    useEffect(() => {
        let editor = null;

        if (typeof window !== "undefined") {
            const existingScript = document.querySelector('script[src*="ckeditor.js"]');
            if (!existingScript) {
                const script = document.createElement("script");
                loadCDNVersion();
                document.body.appendChild(script);
            } else if (window.CKEDITOR) {
                initializeEditor();
            }
        }

        function loadCDNVersion() {
            const cdnScript = document.createElement("script");
            cdnScript.src = "https://cdn.ckeditor.com/4.22.1/full/ckeditor.js";
            cdnScript.async = true;
            cdnScript.onload = initializeEditor;
            document.body.appendChild(cdnScript);
        }

        function initializeEditor() {
            if (editorRef.current && window.CKEDITOR) {
                editor = window.CKEDITOR.replace(editorRef.current, {
                    toolbar: [
                        { name: 'document', items: ['Source', '-', 'NewPage', 'Preview'] },
                        { name: 'clipboard', items: ['Cut', 'Copy', 'Paste', 'PasteText', 'PasteFromWord', '-', 'Undo', 'Redo'] },
                        { name: 'editing', items: ['Find', 'Replace', '-', 'SelectAll'] },
                        '/',
                        { name: 'basicstyles', items: ['Bold', 'Italic', 'Underline', 'Strike', 'Subscript', 'Superscript', '-', 'RemoveFormat'] },
                        { name: 'paragraph', items: ['NumberedList', 'BulletedList', '-', 'Outdent', 'Indent', '-', 'Blockquote', '-', 'JustifyLeft', 'JustifyCenter', 'JustifyRight', 'JustifyBlock'] },
                        { name: 'links', items: ['Link', 'Unlink', 'Anchor'] },
                        { name: 'insert', items: ['Image', 'Table', 'HorizontalRule', 'SpecialChar'] },
                        '/',
                        { name: 'styles', items: ['Styles', 'Format', 'Font', 'FontSize'] },
                        { name: 'colors', items: ['TextColor', 'BGColor'] },
                        { name: 'tools', items: ['Maximize', 'ShowBlocks'] }
                    ],
                    filebrowserImageUploadUrl: '/api/upload/image',
                    height: height,
                    allowedContent: true,
                    // Only remove plugins that cause issues
                    removePlugins: 'elementspath',
                    // Don't add plugins that might not exist in basic build
                    extraPlugins: ''
                });

                // Override the image dialog to handle uploads properly
                editor.on('dialogDefinition', function (ev) {
                    const dialogName = ev.data.name;
                    const dialogDefinition = ev.data.definition;

                    if (dialogName === 'image') {
                        // Get the upload tab
                        const uploadTab = dialogDefinition.getContents('Upload');
                        if (uploadTab) {
                            // Override the upload tab's onOk function
                            const originalOnOk = uploadTab.onOk;
                            uploadTab.onOk = function () {
                                const dialog = this.getDialog();
                                const fileInput = this.getElement().$.querySelector('input[type="file"]');

                                if (fileInput && fileInput.files && fileInput.files.length > 0) {
                                    const file = fileInput.files[0];

                                    // Create FormData and upload
                                    const formData = new FormData();
                                    formData.append('upload', file);

                                    // Show loading message
                                    dialog.setState(window.CKEDITOR.DIALOG_STATE_BUSY);

                                    fetch('/api/upload/image', {
                                        method: 'POST',
                                        body: formData
                                    })
                                        .then(response => response.json())
                                        .then(data => {
                                            dialog.setState(window.CKEDITOR.DIALOG_STATE_IDLE);

                                            if (data.uploaded && data.url) {
                                                // Set the URL and switch to info tab
                                                dialog.setValueOf('info', 'txtUrl', data.url);
                                                dialog.selectPage('info');

                                                // Auto-click OK to insert the image
                                                setTimeout(() => {
                                                    dialog.click('ok');
                                                }, 100);
                                            } else {
                                                alert('Upload failed: ' + (data.error?.message || 'Unknown error'));
                                            }
                                        })
                                        .catch(error => {
                                            dialog.setState(window.CKEDITOR.DIALOG_STATE_IDLE);
                                            alert('Upload failed: ' + error.message);
                                        });

                                    return false; // Prevent default behavior
                                } else if (originalOnOk) {
                                    return originalOnOk.call(this);
                                }
                                return false;
                            };
                        }
                    }
                });

                editor.setData(value || "");
                editor.on('change', function (evt) {
                    const data = evt.editor.getData();
                    onChange(data);
                });
                setLoaded(true);
            }
        }

        return () => {
            if (window.CKEDITOR && editor) {
                editor.destroy();
            }
        };
        // Only run on mount/unmount
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Update editor content if value changes externally
    useEffect(() => {
        if (window.CKEDITOR && loaded) {
            const instance = window.CKEDITOR.instances[editorId];
            if (instance && instance.getData() !== value) {
                // Switch to source mode if setting HTML content
                if (value && value.includes('<')) {
                    instance.setMode('source');
                    setTimeout(() => {
                        instance.setData(value || "");
                        // Switch back to WYSIWYG mode after setting content
                        setTimeout(() => {
                            instance.setMode('wysiwyg');
                        }, 100);
                    }, 100);
                } else {
                    instance.setData(value || "");
                }
            }
        }
    }, [value, loaded, editorId]);

    return (
        <div style={{ margin: "20px 0" }} className={className}>
            <textarea
                ref={editorRef}
                id={editorId}
                defaultValue={value}
                placeholder={placeholder}
                style={{ width: "100%", minHeight: height }}
            />
            {!loaded && <p>Loading editor...</p>}
        </div>
    );
}
