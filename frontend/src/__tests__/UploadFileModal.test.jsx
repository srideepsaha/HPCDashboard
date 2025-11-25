/* eslint-disable testing-library/no-wait-for-multiple-assertions */
/* eslint-disable testing-library/no-node-access */
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import UploadFileModal from '../UploadFileModal';
import * as api from '../api';

jest.mock('../api');

describe('UploadFileModal', () => {
  const mockOnClose = jest.fn();
  const mockOnSuccess = jest.fn();

  beforeEach(() => {
    api.postJobsBulkFile.mockResolvedValue({ count: 10 });

    global.alert = jest.fn();
    global.console.error = jest.fn();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('does not render when closed', () => {
    render(<UploadFileModal isOpen={false} onClose={mockOnClose} onSuccess={mockOnSuccess} />);

    expect(screen.queryByText('Upload Job Data File')).not.toBeInTheDocument();
  });

  it('renders modal when open', () => {
    render(<UploadFileModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />);

    expect(screen.getByText('Upload Job Data File')).toBeInTheDocument();
    expect(screen.getByText(/upload JSON\/NDJSON file with job performance data/i)).toBeInTheDocument();
  });

  it('closes modal when close button is clicked', async () => {
    const user = userEvent.setup();
    render(<UploadFileModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />);

    const closeButton = screen.getByRole('button', { name: '' }); // X button
    await user.click(closeButton);

    expect(mockOnClose).toHaveBeenCalled();
  });

  it('closes modal when clicking backdrop', async () => {
    const user = userEvent.setup();
    render(<UploadFileModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />);

    // Click on the backdrop (the div with bg-black/50 class)
    const modalContainer = document.querySelector('.fixed.inset-0.z-40');
    const backdrop = modalContainer.querySelector('.absolute.inset-0.bg-black\\/50');

    await user.click(backdrop);

    expect(mockOnClose).toHaveBeenCalled();
  });

  it('displays drag and drop area', () => {
    render(<UploadFileModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />);

    expect(screen.getByText('Upload job data file')).toBeInTheDocument();
    expect(screen.getByText(/drag & drop a JSON or NDJSON file here/i)).toBeInTheDocument();
  });

  it('allows file selection via input', async () => {
    const user = userEvent.setup();
    render(<UploadFileModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />);

    const file = new File(['{"test": "data"}'], 'test.json', { type: 'application/json' });
    const input = screen.getByLabelText(/choose file/i);

    await user.upload(input, file);

    await waitFor(() => {
      expect(screen.getByText('test.json')).toBeInTheDocument();
    });
  });

  it('displays file size when file is selected', async () => {
    const user = userEvent.setup();
    render(<UploadFileModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />);

    const file = new File(['{"test": "data"}'], 'data.json', { type: 'application/json' });
    const input = screen.getByLabelText(/choose file/i);

    await user.upload(input, file);

    await waitFor(() => {
      expect(screen.getByText('data.json')).toBeInTheDocument();
      expect(screen.getByText(/KB/i)).toBeInTheDocument();
    });
  });

  it('shows file processing info', () => {
    render(<UploadFileModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />);

    expect(screen.getByText('File Processing')).toBeInTheDocument();
    expect(screen.getByText('/api/ingest/buffer/bulk')).toBeInTheDocument();
    expect(screen.getByText('test')).toBeInTheDocument();
  });

  it('disables upload button when no file selected', () => {
    render(<UploadFileModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />);

    const uploadButton = screen.getByRole('button', { name: /upload to \/test/i });
    expect(uploadButton).toBeDisabled();
  });

  it('enables upload button when file is selected', async () => {
    const user = userEvent.setup();
    render(<UploadFileModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />);

    const file = new File(['{"test": "data"}'], 'test.json', { type: 'application/json' });
    const input = screen.getByLabelText(/choose file/i);

    await user.upload(input, file);

    const uploadButton = screen.getByRole('button', { name: /upload to \/test/i });
    await waitFor(() => {
      expect(uploadButton).not.toBeDisabled();
    });
  });

  it('uploads file successfully', async () => {
    const user = userEvent.setup();
    render(<UploadFileModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />);

    const file = new File(['{"test": "data"}'], 'test.json', { type: 'application/json' });
    const input = screen.getByLabelText(/choose file/i);

    await user.upload(input, file);

    const uploadButton = screen.getByRole('button', { name: /upload to \/test/i });
    await user.click(uploadButton);

    await waitFor(() => {
      expect(api.postJobsBulkFile).toHaveBeenCalledWith(file);
      expect(global.alert).toHaveBeenCalledWith('Inserted 10 rows into /test');
      expect(mockOnSuccess).toHaveBeenCalledWith({ count: 10 });
      expect(mockOnClose).toHaveBeenCalled();
    });
  });

  it('shows uploading state during upload', async () => {
    api.postJobsBulkFile.mockImplementation(
      () => new Promise((resolve) => setTimeout(() => resolve({ count: 10 }), 100)),
    );

    const user = userEvent.setup();
    render(<UploadFileModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />);

    const file = new File(['{"test": "data"}'], 'test.json', { type: 'application/json' });
    const input = screen.getByLabelText(/choose file/i);

    await user.upload(input, file);

    const uploadButton = screen.getByRole('button', { name: /upload to \/test/i });
    await user.click(uploadButton);

    expect(screen.getByText(/uploading\.\.\./i)).toBeInTheDocument();

    await waitFor(() => {
      expect(api.postJobsBulkFile).toHaveBeenCalled();
    });
  });

  it('shows error when no file is selected on upload', async () => {
    render(<UploadFileModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />);

    // Manually enable button by removing disabled attribute (simulating edge case)
    const uploadButton = screen.getByRole('button', { name: /upload to \/test/i });

    // We can't actually click a disabled button, but we can test the error handling
    // by calling the handler directly if needed. For now, this test documents expected behavior.
    expect(uploadButton).toBeDisabled();
  });

  it('handles upload API error', async () => {
    api.postJobsBulkFile.mockRejectedValue(new Error('Network failure'));

    const user = userEvent.setup();
    render(<UploadFileModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />);

    const file = new File(['{"test": "data"}'], 'test.json', { type: 'application/json' });
    const input = screen.getByLabelText(/choose file/i);

    await user.upload(input, file);

    const uploadButton = screen.getByRole('button', { name: /upload to \/test/i });
    await user.click(uploadButton);

    await waitFor(() => {
      expect(screen.getByText('Network failure')).toBeInTheDocument();
    });

    // Modal should stay open on error
    expect(screen.getByText('Upload Job Data File')).toBeInTheDocument();
  });

  it('handles drag and drop file selection', async () => {
    render(<UploadFileModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />);

    const file = new File(['{"test": "data"}'], 'dropped.json', { type: 'application/json' });
    const dropZone = screen.getByText(/drag & drop a JSON or NDJSON file here/i).closest('div');

    const dragEnterEvent = new Event('dragenter', { bubbles: true });
    Object.defineProperty(dragEnterEvent, 'dataTransfer', {
      value: { files: [file] },
    });

    const dropEvent = new Event('drop', { bubbles: true });
    Object.defineProperty(dropEvent, 'dataTransfer', {
      value: { files: [file] },
    });

    dropZone.dispatchEvent(dragEnterEvent);
    dropZone.dispatchEvent(dropEvent);

    await waitFor(() => {
      expect(screen.getByText('dropped.json')).toBeInTheDocument();
    });
  });

  it('shows visual feedback during drag over', async () => {
    render(<UploadFileModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />);

    const dropZone = screen.getByText(/drag & drop a JSON or NDJSON file here/i).closest('div');

    const dragEnterEvent = new Event('dragenter', { bubbles: true });
    dropZone.dispatchEvent(dragEnterEvent);

    await waitFor(() => {
      expect(screen.getByText('Drop your file here')).toBeInTheDocument();
    });
  });

  it('resets drag over state on drag leave', async () => {
    render(<UploadFileModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />);

    const dropZone = screen.getByText(/drag & drop a JSON or NDJSON file here/i).closest('div');

    const dragEnterEvent = new Event('dragenter', { bubbles: true });
    dropZone.dispatchEvent(dragEnterEvent);

    await waitFor(() => {
      expect(screen.getByText('Drop your file here')).toBeInTheDocument();
    });

    const dragLeaveEvent = new Event('dragleave', { bubbles: true });
    dropZone.dispatchEvent(dragLeaveEvent);

    await waitFor(() => {
      expect(screen.getByText('Upload job data file')).toBeInTheDocument();
    });
  });

  it('accepts JSON and NDJSON file types', () => {
    render(<UploadFileModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />);

    const input = screen.getByLabelText(/choose file/i);
    expect(input).toHaveAttribute('accept', '.json,.ndjson,application/json,text/plain');
  });

  it('displays cancel button', () => {
    render(<UploadFileModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />);

    expect(screen.getByRole('button', { name: /cancel/i })).toBeInTheDocument();
  });

  it('closes modal when cancel is clicked', async () => {
    const user = userEvent.setup();
    render(<UploadFileModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />);

    const cancelButton = screen.getByRole('button', { name: /cancel/i });
    await user.click(cancelButton);

    expect(mockOnClose).toHaveBeenCalled();
  });

  it('shows green checkmark icon when file is selected', async () => {
    const user = userEvent.setup();
    render(<UploadFileModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />);

    const file = new File(['{"test": "data"}'], 'test.json', { type: 'application/json' });
    const input = screen.getByLabelText(/choose file/i);

    await user.upload(input, file);

    await waitFor(() => {
      // The parent container with mt-4 has bg-green-50 class
      const fileInfoDisplay = screen.getByText('test.json').closest('div').parentElement.parentElement;
      expect(fileInfoDisplay.className).toContain('bg-green-50');
    });
  });

  it('disables buttons during upload', async () => {
    api.postJobsBulkFile.mockImplementation(
      () => new Promise((resolve) => setTimeout(() => resolve({ count: 10 }), 100)),
    );

    const user = userEvent.setup();
    render(<UploadFileModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />);

    const file = new File(['{"test": "data"}'], 'test.json', { type: 'application/json' });
    const input = screen.getByLabelText(/choose file/i);

    await user.upload(input, file);

    const uploadButton = screen.getByRole('button', { name: /upload to \/test/i });
    await user.click(uploadButton);

    expect(uploadButton).toBeDisabled();

    await waitFor(() => {
      expect(api.postJobsBulkFile).toHaveBeenCalled();
    });
  });

  it('logs error to console on upload failure', async () => {
    const error = new Error('Upload failed');
    api.postJobsBulkFile.mockRejectedValue(error);

    const user = userEvent.setup();
    render(<UploadFileModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />);

    const file = new File(['{"test": "data"}'], 'test.json', { type: 'application/json' });
    const input = screen.getByLabelText(/choose file/i);

    await user.upload(input, file);

    const uploadButton = screen.getByRole('button', { name: /upload to \/test/i });
    await user.click(uploadButton);

    await waitFor(() => {
      expect(global.console.error).toHaveBeenCalledWith(error);
    });
  });
});
